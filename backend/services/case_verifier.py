"""Verify case citations against CourtListener, then analyze with Claude."""
from __future__ import annotations
import json
import re
import httpx
import anthropic

# Matches standard citation format: "347 U.S. 483" → (volume, reporter, page)
_CITATION_RE = re.compile(r'^(\d+)\s+(.+?)\s+(\d+)$')
from ..models.citation import CaseResult
from ..config import settings

CL_BASE = "https://www.courtlistener.com/api/rest/v4"
OPINION_CHAR_LIMIT = 8000

SYSTEM_PROMPT = """You are a legal research assistant. You will be given:
1. A case citation
2. The proposition the document claims this case stands for
3. The actual opinion text of the case

Determine whether the document's claimed proposition accurately reflects what the
case held or stated. Return ONLY valid JSON with this exact schema:
{
  "proposition_match": true or false,
  "match_confidence": "high" or "medium" or "low",
  "analysis_note": "1-2 sentence explanation",
  "relevant_excerpt": "key passage from the opinion that confirms or contradicts the claim"
}
Do not include any text outside the JSON object."""


async def verify(citation: CaseResult) -> CaseResult:
    """Full verification pipeline: lookup → opinion → Claude analysis."""
    async with httpx.AsyncClient(timeout=20.0) as client:
        # Step 1 — CourtListener lookup
        cluster = await _lookup_cluster(client, citation.raw_text)

        if cluster is None:
            return await _web_fallback(citation)

        citation.case_name = cluster.get("case_name", "Unknown")
        citation.court = cluster.get("docket", {}).get("court_id") if isinstance(cluster.get("docket"), dict) else cluster.get("court", "Unknown")
        citation.decision_date = cluster.get("date_filed")
        citation.courtlistener_url = (
            f"https://www.courtlistener.com{cluster.get('absolute_url', '')}"
        )
        citation.status = "verified"

        # Step 2 — Fetch opinion text
        cluster_id = cluster.get("id") or _extract_id_from_url(cluster.get("resource_uri", ""))
        opinion_text = ""
        if cluster_id:
            opinion_text = await _fetch_opinion_text(client, cluster_id)

        citation.opinion_html = opinion_text[:15000] if opinion_text else None

        # Step 3 — Claude proposition analysis
        if opinion_text and citation.context_proposition:
            analysis = await _analyze_proposition(citation, opinion_text)
            citation.proposition_match = analysis.get("proposition_match")
            citation.match_confidence = analysis.get("match_confidence")
            citation.analysis_note = analysis.get("analysis_note")
            citation.relevant_excerpt = analysis.get("relevant_excerpt")
            if citation.proposition_match is False:
                citation.status = "mismatch"

    return citation


async def _lookup_cluster(client: httpx.AsyncClient, raw_text: str) -> dict | None:
    import logging
    log = logging.getLogger("case_verifier")
    headers = {}
    if settings.courtlistener_api_token:
        headers["Authorization"] = f"Token {settings.courtlistener_api_token}"
    else:
        log.warning("NO COURTLISTENER TOKEN — will always fall back to web search")

    log.warning("CL_LOOKUP raw=%r token=%s", raw_text, bool(settings.courtlistener_api_token))

    # Strategy 1: parse into volume/reporter/page and use v4 filter params
    m = _CITATION_RE.match(raw_text.strip())
    log.warning("CL_REGEX match=%s groups=%s", bool(m), m.groups() if m else None)
    if m:
        volume, reporter, page = m.group(1), m.group(2).strip(), m.group(3)
        params = {
            "citations__volume": volume,
            "citations__reporter": reporter,
            "citations__page": page,
            "format": "json",
        }
        try:
            resp = await client.get(f"{CL_BASE}/clusters/", headers=headers, params=params)
            body = resp.json()
            results = body.get("results", [])
            log.warning("CL_S1 status=%s results=%s", resp.status_code, len(results))
            if resp.status_code == 200 and results:
                log.warning("CL_S1 found: %s", results[0].get("case_name"))
                return results[0]
        except Exception as e:
            log.warning("CL_S1 exception: %s", e)

    # Strategy 2: full-text search endpoint fallback
    try:
        resp = await client.get(
            f"{CL_BASE}/search/",
            headers=headers,
            params={"citation": raw_text, "type": "o", "format": "json"},
        )
        if resp.status_code == 200:
            results = resp.json().get("results", [])
            if results:
                # search results have cluster_id; fetch the full cluster
                cluster_id = results[0].get("cluster_id")
                if cluster_id:
                    r2 = await client.get(
                        f"{CL_BASE}/clusters/{cluster_id}/",
                        headers=headers,
                        params={"format": "json"},
                    )
                    if r2.status_code == 200:
                        return r2.json()
    except Exception:
        pass

    return None


async def _fetch_opinion_text(client: httpx.AsyncClient, cluster_id: str | int) -> str:
    headers = {}
    if settings.courtlistener_api_token:
        headers["Authorization"] = f"Token {settings.courtlistener_api_token}"

    params = {
        "cluster": cluster_id,
        "fields": "id,html_with_citations,plain_text",
        "format": "json",
    }
    try:
        resp = await client.get(f"{CL_BASE}/opinions/", headers=headers, params=params)
        if resp.status_code == 200:
            results = resp.json().get("results", [])
            if results:
                opinion = results[0]
                text = opinion.get("html_with_citations") or opinion.get("plain_text") or ""
                return text
    except Exception:
        pass
    return ""


async def _analyze_proposition(citation: CaseResult, opinion_text: str) -> dict:
    try:
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        user_message = (
            f"Citation: {citation.raw_text}\n\n"
            f"Document claims this case stands for:\n\"{citation.context_proposition}\"\n\n"
            f"Actual case opinion text (truncated):\n\"{opinion_text[:OPINION_CHAR_LIMIT]}\""
        )
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=512,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_message}],
        )
        raw = response.content[0].text.strip()
        # Strip markdown code fences if present
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        return json.loads(raw)
    except Exception as e:
        return {
            "proposition_match": None,
            "match_confidence": "low",
            "analysis_note": f"Claude analysis unavailable: {str(e)[:100]}",
            "relevant_excerpt": None,
        }


async def _web_fallback(citation: CaseResult) -> CaseResult:
    """Fall back to Tavily web search when CourtListener has no result."""
    from tavily import TavilyClient  # type: ignore

    citation.status = "unverified_web_fallback"
    citation.source_note = (
        "⚠️ CourtListener could not verify this citation. "
        "Results below are from a general web search and require manual verification."
    )

    if not settings.tavily_api_key:
        return citation

    try:
        tavily = TavilyClient(api_key=settings.tavily_api_key)
        results = tavily.search(
            f"{citation.raw_text} case law legal",
            max_results=3,
            search_depth="basic",
        )
        citation.web_fallback_results = [
            {"title": r.get("title"), "url": r.get("url"), "content": r.get("content", "")[:400]}
            for r in results.get("results", [])
        ]
    except Exception:
        pass

    return citation


def _extract_id_from_url(url: str) -> str | None:
    parts = [p for p in url.rstrip("/").split("/") if p]
    return parts[-1] if parts else None
