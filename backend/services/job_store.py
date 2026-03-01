"""In-memory job store with TTL cleanup."""
from __future__ import annotations
import time
import threading
from typing import Optional
from ..models.job import Job
from ..models.citation import CaseResult, StatuteResult

_store: dict[str, tuple[Job, float]] = {}
_lock = threading.Lock()


def set_job(job: Job, ttl: int = 3600) -> None:
    with _lock:
        _store[job.job_id] = (job, time.time() + ttl)


def get_job(job_id: str) -> Optional[Job]:
    with _lock:
        entry = _store.get(job_id)
        if entry is None:
            return None
        job, expires_at = entry
        if time.time() > expires_at:
            del _store[job_id]
            return None
        return job


def update_citation(job_id: str, result: CaseResult | StatuteResult) -> None:
    with _lock:
        entry = _store.get(job_id)
        if entry is None:
            return
        job, expires_at = entry
        for i, cit in enumerate(job.citations):
            if cit.id == result.id:
                job.citations[i] = result
                break


def mark_complete(job_id: str) -> None:
    with _lock:
        entry = _store.get(job_id)
        if entry:
            job, expires_at = entry
            job.status = "complete"


def cleanup_expired() -> None:
    with _lock:
        now = time.time()
        expired = [k for k, (_, exp) in _store.items() if now > exp]
        for k in expired:
            del _store[k]
