from __future__ import annotations
from typing import Literal
from pydantic import BaseModel
from .citation import CaseResult, StatuteResult, CitationRecord


class Job(BaseModel):
    job_id: str
    filename: str
    plain_text: str
    status: Literal["pending", "processing", "complete", "error"] = "pending"
    citations: list[CaseResult | StatuteResult] = []
    error_message: str | None = None
