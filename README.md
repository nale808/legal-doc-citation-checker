# Legal Doc Citation Checker

An AI-powered tool that automatically verifies every legal citation in a brief or memo — checking whether cases exist, whether statutes are current, and whether the propositions attributed to them are accurate.

![Upload Screen](docs/screenshots/01-upload-screen.png)

---

## Features

- **Drag-and-drop upload** — supports PDF and DOCX files up to 20 MB
- **Automatic citation extraction** — detects case citations and statute references using [eyecite](https://github.com/freelawproject/eyecite)
- **AI-powered proposition matching** — uses Claude (Anthropic) to compare the document's claimed proposition against the actual case text or statute language
- **Real-time streaming results** — citations are verified in parallel and streamed to the UI as they complete
- **Trust score & grade** — aggregates results into an overall reliability score with letter grade
- **Leaderboard** — tracks documents verified per session with a persistent leaderboard

---

## Screenshots

### Upload Screen
![Upload Screen](docs/screenshots/01-upload-screen.png)

### File Selected
![File Selected](docs/screenshots/02-file-selected.png)

### Results View
![Results View](docs/screenshots/03-results-view.png)

### Citation Panel
![Citation Panel](docs/screenshots/04-citation-panel.png)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, Framer Motion |
| Backend | Python 3.12+, FastAPI, SSE-Starlette |
| Citation extraction | [eyecite](https://github.com/freelawproject/eyecite) |
| Case lookup | [CourtListener API](https://www.courtlistener.com/api/) |
| Statute lookup | Tavily web search |
| AI analysis | Anthropic Claude API |
| Document parsing | pdfplumber, python-docx |

---

## Project Structure

```
legal-doc-citation-checker/
├── frontend/               # React + Vite SPA
│   └── src/
│       ├── api/            # fetch wrappers & SSE hook
│       ├── components/     # UI components
│       ├── store/          # Zustand state management
│       └── types/          # TypeScript types
└── backend/                # FastAPI application
    ├── api/routes/         # upload, verify, leaderboard endpoints
    ├── services/           # business logic
    │   ├── document_parser.py
    │   ├── citation_extractor.py
    │   ├── case_verifier.py
    │   ├── statute_verifier.py
    │   └── job_store.py
    └── config.py           # environment settings
```

---

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 20+
- API keys for: [Anthropic](https://console.anthropic.com/), [CourtListener](https://www.courtlistener.com/sign-in/), [Tavily](https://tavily.com/)

### Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env`:

```env
ANTHROPIC_API_KEY=sk-ant-...
COURTLISTENER_API_TOKEN=...
TAVILY_API_KEY=tvly-...
```

Start the backend:

```bash
python -m uvicorn backend.main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## How It Works

1. **Upload** — drag a PDF or DOCX onto the upload zone
2. **Parse** — the backend extracts plain text using pdfplumber / python-docx
3. **Extract citations** — eyecite identifies case and statute citations and their position in the document
4. **Verify** — each citation is verified in parallel:
   - *Cases* — looked up in CourtListener; Claude compares the proposition in the brief against the actual opinion text
   - *Statutes* — current text retrieved via Tavily; Claude checks whether the claimed excerpt matches
5. **Stream** — results are streamed back to the browser as each citation completes via Server-Sent Events
6. **Score** — a trust score (0–100) and letter grade are computed from the verification results

---

## Citation Statuses

| Status | Meaning |
|--------|---------|
| ✅ Verified | Case/statute found and proposition is accurate |
| ⚠️ Mismatch | Found, but the stated proposition does not match the actual holding |
| ❌ Not Found | Citation could not be located in any source |
| 🔵 Pending | Verification in progress |

---

## Limitations

- Scanned / image-only PDFs are not supported (no OCR)
- CourtListener coverage is primarily U.S. federal courts and some state courts
- AI proposition matching may miss nuanced legal distinctions

---

## License

MIT
