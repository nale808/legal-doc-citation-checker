"""Leaderboard endpoints."""
from fastapi import APIRouter
from pydantic import BaseModel
from ...services.leaderboard import submit_score, get_leaderboard

router = APIRouter()


class ScoreSubmit(BaseModel):
    username: str
    count: int


@router.post("/leaderboard")
def post_score(body: ScoreSubmit):
    submit_score(body.username, body.count)
    return {"ok": True}


@router.get("/leaderboard")
def fetch_leaderboard(username: str = ""):
    return get_leaderboard(username or None)
