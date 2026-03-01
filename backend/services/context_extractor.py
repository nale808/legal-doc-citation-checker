"""Extract the proposition/claim surrounding a citation in the document text."""
from __future__ import annotations
import re

CONTEXT_WINDOW = 600  # chars on each side of the citation span


def extract_context(plain_text: str, span_start: int, span_end: int) -> str:
    """Return the document's claimed proposition around a citation."""
    window_start = max(0, span_start - CONTEXT_WINDOW)
    window_end = min(len(plain_text), span_end + CONTEXT_WINDOW)
    surrounding = plain_text[window_start:window_end]

    # Pattern 1 — look for a direct quotation near the citation
    quoted = re.compile(
        r'(?:provides?|states?|reads?|says?|holds?|ruled?|found|explain)\s*[:\,]?\s*'
        r'[\"\u201c\u2018](.*?)[\"\u201d\u2019]',
        re.DOTALL | re.IGNORECASE,
    )
    m = quoted.search(surrounding)
    if m:
        return m.group(1).strip()[:800]

    # Pattern 2 — take the 2 sentences immediately before the citation
    before = plain_text[window_start:span_start].strip()
    sentences = re.split(r'(?<=[.!?])\s+', before)
    proposition = " ".join(sentences[-2:]).strip() if sentences else before
    if len(proposition) < 30:
        # If before is too short, take 2 sentences after instead
        after = plain_text[span_end:span_end + CONTEXT_WINDOW].strip()
        sentences_after = re.split(r'(?<=[.!?])\s+', after)
        proposition = " ".join(sentences_after[:2]).strip()

    return proposition[:800] if proposition else "No surrounding context found."
