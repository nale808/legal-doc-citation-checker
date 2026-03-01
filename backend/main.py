"""FastAPI application entry point."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .api.routes import upload, verify, leaderboard

app = FastAPI(title="Legal Citation Verifier", version="1.0.0")

# CORS — allow the Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api")
app.include_router(verify.router, prefix="/api")
app.include_router(leaderboard.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}
