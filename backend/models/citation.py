from __future__ import annotations
from typing import Literal
from pydantic import BaseModel


class CitationRecord(BaseModel):
    id: str
    raw_text: str
    citation_type: Literal["case", "statute", "other"]
    span_start: int
    span_end: int
    context_proposition: str
    status: Literal[
        "pending",
        "verified",
        "not_found",
        "mismatch",
        "error",
        "unverified_web_fallback",
    ] = "pending"
    source_note: str | None = None


class CaseResult(CitationRecord):
    citation_type: Literal["case"] = "case"
    case_name: str | None = None
    court: str | None = None
    decision_date: str | None = None
    courtlistener_url: str | None = None
    proposition_match: bool | None = None
    match_confidence: Literal["high", "medium", "low"] | None = None
    analysis_note: str | None = None
    relevant_excerpt: str | None = None
    opinion_html: str | None = None
    web_fallback_results: list[dict] | None = None


class StatuteResult(CitationRecord):
    citation_type: Literal["statute"] = "statute"
    statute_title: str | None = None
    is_amended: bool | None = None
    amendment_note: str | None = None
    claimed_excerpt: str | None = None
    current_excerpt: str | None = None
    source_url: str | None = None
    confidence: Literal["high", "medium", "low"] | None = None
    web_fallback_results: list[dict] | None = None
