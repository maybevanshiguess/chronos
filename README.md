# Chronos — Modern AI Meeting Agent

Turn meetings into a continuously evolving knowledge graph: summaries, decisions & action items, conversational Q&A, decision evolution timelines, and an interactive knowledge graph.

## Stack
- **Backend:** Python FastAPI + SQLite (`backend/`)
- **Frontend:** Next.js (App Router) + Tailwind CSS (`frontend/`)
- **NLP:** Built-in rule-based extractor (works with **zero API keys**); optional free [Google Gemini](https://aistudio.google.com/app/apikey) fallback via `.env`

## Quick start

### 1. Backend
```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```
API docs: http://127.0.0.1:8000/docs

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev   # http://localhost:3000
```

### 3. Optional Gemini key (free)
Create `backend/.env`:
```
GEMINI_API_KEY=your_free_google_ai_studio_key
```
Restart the backend. If left blank, the app runs fully offline with the local extractor.

## Demo
1. Open http://localhost:3000
2. Click **Load Sample Meetings** (3 pre-made realistic meetings)
3. Open any meeting and explore:
   - **Summary** — auto-generated summary, decisions, action items, topics
   - **Decision Timeline** — how each decision evolved (proposed → agreed → implemented) with actors and timestamps
   - **Chat Q&A** — ask natural-language questions about the meeting
   - **Knowledge Graph** — interactive graph of meetings, people, decisions, topics, and action items

## Project layout
```
chronos/
├── backend/           # FastAPI app, SQLite DB, local NLP extractor, sample data
├── frontend/          # Next.js + Tailwind frontend
└── README.md
```