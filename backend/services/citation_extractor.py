"""Extract and classify citations from plain text using eyecite."""
from __future__ import annotations
import uuid
from eyecite import get_citations
from eyecite.models import FullCaseCitation, FullLawCitation
from .context_extractor import extract_context
from ..models.citation import CaseResult, StatuteResult


def extract_citations(
    plain_text: str,
) -> list[CaseResult | StatuteResult]:
    """Run eyecite on the text and return classified citation objects."""
    try:
        raw_citations = get_citations(plain_text)
    except Exception:
        raw_citations = []

    results: list[CaseResult | StatuteResult] = []

    for cit in raw_citations:
        token = getattr(cit, "token", None)
        if token is None:
            continue

        span_start = getattr(token, "start", 0)
        span_end = getattr(token, "end", span_start + len(str(cit)))
        raw_text = plain_text[span_start:span_end]
        cit_id = f"cit_{uuid.uuid4().hex[:8]}"
        context = extract_context(plain_text, span_start, span_end)

        if isinstance(cit, FullCaseCitation):
            results.append(
                CaseResult(
                    id=cit_id,
                    raw_text=raw_text,
                    citation_type="case",
                    span_start=span_start,
                    span_end=span_end,
                    context_proposition=context,
                    status="pending",
                )
            )
        elif isinstance(cit, FullLawCitation):
            results.append(
                StatuteResult(
                    id=cit_id,
                    raw_text=raw_text,
                    citation_type="statute",
                    span_start=span_start,
                    span_end=span_end,
                    context_proposition=context,
                    status="pending",
                )
            )

    return results
