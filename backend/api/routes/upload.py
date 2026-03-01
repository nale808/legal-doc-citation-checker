"""POST /api/upload — accept a PDF or DOCX, extract citations, return job."""
from __future__ import annotations
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException
from ...services.document_parser import parse_document
from ...services.citation_extractor import extract_citations
from ...services import job_store
from ...models.job import Job
from ...config import settings

router = APIRouter()
MAX_BYTES = settings.max_file_size_mb * 1024 * 1024


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    # Validate file type
    filename = file.filename or ""
    if not (filename.lower().endswith(".pdf") or filename.lower().endswith(".docx")):
        raise HTTPException(status_code=400, detail="Only .pdf and .docx files are supported.")

    # Read and size-check
    file_bytes = await file.read()
    if len(file_bytes) > MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size is {settings.max_file_size_mb}MB.",
        )

    # Parse text
    try:
        plain_text = parse_document(file_bytes, filename)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Could not parse document: {str(e)}")

    if not plain_text.strip():
        raise HTTPException(
            status_code=422,
            detail="No text could be extracted from this document. "
                   "Scanned/image-only PDFs are not supported.",
        )

    # Extract citations
    citations = extract_citations(plain_text)

    # Build and store job
    job_id = str(uuid.uuid4())
    job = Job(
        job_id=job_id,
        filename=filename,
        plain_text=plain_text,
        status="pending",
        citations=citations,
    )
    job_store.set_job(job, ttl=settings.job_ttl_seconds)

    return {
        "job_id": job_id,
        "filename": filename,
        "total_citations": len(citations),
        "plain_text": plain_text,
        "citations": [c.model_dump() for c in citations],
    }
