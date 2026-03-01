"""In-memory leaderboard store — tracks total citations verified per username."""
from __future__ import annotations
import threading
from typing import Optional

_lock = threading.Lock()
_scores: dict[str, int] = {}  # username -> lifetime total


def submit_score(username: str, count: int) -> None:
    """Add count to a user's running total."""
    if not username or count <= 0:
        return
    with _lock:
        _scores[username] = _scores.get(username, 0) + count


def get_leaderboard(username: Optional[str] = None) -> dict:
    """Return top-10 scores plus the requesting user's rank (if outside top 10)."""
    with _lock:
        sorted_scores = sorted(_scores.items(), key=lambda x: x[1], reverse=True)

    top10 = [
        {"rank": i + 1, "username": u, "total": s}
        for i, (u, s) in enumerate(sorted_scores[:10])
    ]

    user_entry = None
    if username:
        for i, (u, s) in enumerate(sorted_scores):
            if u == username:
                user_entry = {"rank": i + 1, "username": u, "total": s}
                break

    return {"top10": top10, "user": user_entry}
