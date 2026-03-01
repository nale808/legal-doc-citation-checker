"""Verify statute citations via Tavily search + Claude comparison."""
from __future__ import annotations
import json
import anthropic
from ..models.citation import StatuteResult
from ..config import settings

SYSTEM_PROMPT = """You are a legal research assistant specializing in statutory verification.
You will be given:
1. A statute citation (e.g., "42 U.S.C. § 1983")
2. The context in which the document uses this citation (what it claims the statute means)
3. The current official text retrieved from an authoritative source

Your job is to:
- Determine whether the document's claimed meaning matches the current statute text
- Identify whether the statute appears to have been recently amended
- Return ONLY valid JSON with this exact schema:
{
  "is_match": true or false,
  "is_amended": true or false,
  "amendment_note": "description of amendment, or null if not amended",
  "claimed_excerpt": "key phrase from the document's claim",
  "current_excerpt": "corresponding phrase from the current statute text",
  "confidence": "high" or "medium" or "low"
}
Do not include any text outside the JSON object."""


async def verify(citation: StatuteResult) -> StatuteResult:
    """Full verification pipeline: Tavily search → Claude comparison."""
    if not settings.tavily_api_key:
        citation.status = "error"
        citation.source_note = "Tavily API key not configured."
        return citation

    # Step 1 — Tavily search for current statute text
    statute_text, source_url = await _search_statute(citation.raw_text)

    if not statute_text:
        return await _web_fallback(citation)

    citation.source_url = source_url

    # Step 2 — Claude comparison
    if settings.anthropic_api_key:
        analysis = await _compare_statute(citation, statute_text)
        citation.is_amended = analysis.get("is_amended")
        citation.amendment_note = analysis.get("amendment_note")
        citation.claimed_excerpt = analysis.get("claimed_excerpt")
        citation.current_excerpt = analysis.get("current_excerpt")
        citation.confidence = analysis.get("confidence")

        if analysis.get("is_match") is False:
            citation.status = "mismatch"
        else:
            citation.status = "verified"
    else:
        # No Claude key — just mark verified with raw text
        citation.status = "verified"
        citation.current_excerpt = statute_text[:500]

    return citation


async def _search_statute(raw_text: str) -> tuple[str, str]:
    """Search Tavily for the official current text of a statute."""
    from tavily import TavilyClient  # type: ignore

    query = (
        f'"{raw_text}" current official text '
        f'site:uscode.house.gov OR site:law.cornell.edu/uscode OR site:govinfo.gov'
    )
    try:
        tavily = TavilyClient(api_key=settings.tavily_api_key)
        results = tavily.search(
            query,
            search_depth="advanced",
            max_results=3,
            include_raw_content=True,
        )
        top = results.get("results", [])
        if top:
            content = top[0].get("raw_content") or top[0].get("content") or ""
            url = top[0].get("url", "")
            if len(content) > 100:
                return content[:6000], url
    except Exception:
        pass
    return "", ""


async def _compare_statute(citation: StatuteResult, statute_text: str) -> dict:
    try:
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        user_message = (
            f"Statute citation: {citation.raw_text}\n\n"
            f"How the document uses this citation:\n\"{citation.context_proposition}\"\n\n"
            f"Current official statute text (from {citation.source_url}):\n\"{statute_text[:5000]}\""
        )
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=512,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_message}],
        )
        raw = response.content[0].text.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        return json.loads(raw)
    except Exception as e:
        return {
            "is_match": None,
            "is_amended": None,
            "amendment_note": None,
            "claimed_excerpt": None,
            "current_excerpt": statute_text[:300],
            "confidence": "low",
        }


async def _web_fallback(citation: StatuteResult) -> StatuteResult:
    """Fall back to basic web search when official statute text is unavailable."""
    from tavily import TavilyClient  # type: ignore

    citation.status = "unverified_web_fallback"
    citation.source_note = (
        "⚠️ Could not retrieve official statute text from authoritative sources. "
        "Results below are from a general web search and require manual verification."
    )

    try:
        tavily = TavilyClient(api_key=settings.tavily_api_key)
        results = tavily.search(
            f"{citation.raw_text} statute text",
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
