"""GET /api/verify/{job_id} — SSE stream of citation verification results."""
from __future__ import annotations
import asyncio
import json
from fastapi import APIRouter, HTTPException, Request
from sse_starlette.sse import EventSourceResponse
from ...services import job_store
from ...services import case_verifier, statute_verifier
from ...models.citation import CaseResult, StatuteResult

router = APIRouter()

CASE_CONCURRENCY = 8  # concurrent CourtListener requests


@router.get("/verify/{job_id}")
async def stream_verification(job_id: str, request: Request):
    job = job_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or expired.")

    async def event_generator():
        job.status = "processing"
        job_store.set_job(job)

        case_citations = [c for c in job.citations if isinstance(c, CaseResult)]
        statute_citations = [c for c in job.citations if isinstance(c, StatuteResult)]

        # --- Cases: concurrent with semaphore ---
        semaphore = asyncio.Semaphore(CASE_CONCURRENCY)

        async def verify_case(cit: CaseResult):
            async with semaphore:
                return await case_verifier.verify(cit)

        tasks = [asyncio.ensure_future(verify_case(c)) for c in case_citations]

        for future in asyncio.as_completed(tasks):
            if await request.is_disconnected():
                for t in tasks:
                    t.cancel()
                return
            try:
                result = await future
                job_store.update_citation(job_id, result)
                yield {"event": "citation_result", "data": json.dumps(result.model_dump())}
            except Exception as e:
                yield {"event": "error", "data": json.dumps({"message": str(e)})}

        # --- Statutes: sequential (each has 2+ external calls) ---
        for cit in statute_citations:
            if await request.is_disconnected():
                return
            try:
                result = await statute_verifier.verify(cit)
                job_store.update_citation(job_id, result)
                yield {"event": "citation_result", "data": json.dumps(result.model_dump())}
            except Exception as e:
                yield {"event": "error", "data": json.dumps({"message": str(e)})}

        job_store.mark_complete(job_id)
        yield {
            "event": "done",
            "data": json.dumps({
                "job_id": job_id,
                "total": len(job.citations),
            }),
        }

    return EventSourceResponse(event_generator())


@router.get("/jobs/{job_id}")
async def get_job_status(job_id: str):
    """Snapshot endpoint for reconnect / polling fallback."""
    job = job_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or expired.")
    return {
        "job_id": job.job_id,
        "status": job.status,
        "filename": job.filename,
        "total_citations": len(job.citations),
        "citations": [c.model_dump() for c in job.citations],
    }
