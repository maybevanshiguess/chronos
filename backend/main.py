"""Chronos backend: FastAPI + SQLite meeting intelligence."""
import json
import os
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from db import init_db, tx, migrate_db
import extractor_fixed as extractor
import sample_data

load_dotenv()

app = FastAPI(title="Chronos — Meeting Intelligence API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "Chronos API is running", "docs": "/docs"}


class MeetingCreate(BaseModel):
    title: str
    transcript: str
    consent: bool = False


class ChatIn(BaseModel):
    meeting_id: str
    question: str
    history: list = []


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@app.on_event("startup")
def _startup() -> None:
    init_db()
    migrate_db()


# ---------------- Meetings ----------------

@app.get("/api/meetings")
def list_meetings():
    with tx() as conn:
        rows = conn.execute("""
            SELECT m.id, m.title, m.created_at, m.updated_at, m.summary,
                   (SELECT COUNT(*) FROM decisions d WHERE d.meeting_id = m.id) AS decisions_count,
                   (SELECT COUNT(*) FROM action_items a WHERE a.meeting_id = m.id) AS actions_count
            FROM meetings m
            ORDER BY m.created_at DESC
        """).fetchall()
    return [dict(r) for r in rows]


@app.post("/api/meetings")
def create_meeting(payload: MeetingCreate):
    if not payload.title or not payload.title.strip():
        raise HTTPException(status_code=400, detail="Title is required")
    if not payload.transcript or not payload.transcript.strip():
        raise HTTPException(status_code=400, detail="Transcript is required")
    if not payload.consent:
        raise HTTPException(status_code=400, detail="Participant consent is required")
    mid = str(uuid.uuid4())
    created = now_iso()
    extraction = extractor.extract(
        payload.transcript, use_gemini=bool(os.getenv("GEMINI_API_KEY"))
    )
    participants = extraction.get("people", [])
    with tx() as conn:
        conn.execute(
            "INSERT INTO meetings (id, title, transcript, created_at, updated_at, summary, participants) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (mid, payload.title.strip(), payload.transcript, created, created,
             extraction.get("summary"), json.dumps(participants)),
        )
        for d in extraction.get("decisions", []):
            did = str(uuid.uuid4())
            conn.execute(
                "INSERT INTO decisions (id, meeting_id, text, stage, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (did, mid, d["text"], d.get("stage", "proposed"), created, created),
            )
            conn.execute(
                "INSERT INTO decision_evolution (id, decision_id, stage, text, actor, timestamp) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (str(uuid.uuid4()), did, d.get("stage", "proposed"), d["text"], "system", created),
            )
        for a in extraction.get("action_items", []):
            conn.execute(
                "INSERT INTO action_items (id, meeting_id, text, owner, due_date, status, created_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (str(uuid.uuid4()), mid, a["text"], a.get("owner"), a.get("due_date"),
                 a.get("status", "pending"), created),
            )
        for t in extraction.get("topics", []):
            conn.execute(
                "INSERT INTO topics (id, meeting_id, name, mention_count) VALUES (?, ?, ?, ?)",
                (str(uuid.uuid4()), mid, t["name"], t.get("mention_count", 1)),
            )
    return get_meeting(mid)


@app.post("/api/meetings/load-sample")
def load_sample():
    created = 0
    for s in sample_data.SAMPLES:
        with tx() as conn:
            exists = conn.execute("SELECT id FROM meetings WHERE title=?", (s["title"],)).fetchone()
            if exists:
                continue
            mid = str(uuid.uuid4())
            now = now_iso()
            conn.execute(
                "INSERT INTO meetings (id, title, transcript, created_at, updated_at, summary, participants, consent) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (mid, s["title"], s["transcript"], now, now, s.get("summary"), json.dumps(s.get("participants", [])), 1),
            )
            for d in s.get("decisions", []):
                did = str(uuid.uuid4())
                conn.execute(
                    "INSERT INTO decisions (id, meeting_id, text, stage, created_at, updated_at) "
                    "VALUES (?, ?, ?, ?, ?, ?)",
                    (did, mid, d["text"], d.get("stage", "proposed"), now, now),
                )
                for evo in d.get("evolution", []):
                    conn.execute(
                        "INSERT INTO decision_evolution (id, decision_id, stage, text, actor, timestamp) "
                        "VALUES (?, ?, ?, ?, ?, ?)",
                        (str(uuid.uuid4()), did, evo["stage"], evo["text"], evo.get("actor", ""), evo.get("timestamp", now)),
                    )
            for a in s.get("action_items", []):
                conn.execute(
                    "INSERT INTO action_items (id, meeting_id, text, owner, due_date, status, created_at) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (str(uuid.uuid4()), mid, a["text"], a.get("owner"), a.get("due_date"), a.get("status", "pending"), now),
                )
            for t in s.get("topics", []):
                conn.execute(
                    "INSERT INTO topics (id, meeting_id, name, mention_count) VALUES (?, ?, ?, ?)",
                    (str(uuid.uuid4()), mid, t["name"], t.get("mention_count", 1)),
                )
            created += 1
    return {"loaded": created}


@app.delete("/api/meetings/{meeting_id}")
def delete_meeting(meeting_id: str):
    with tx() as conn:
        row = conn.execute("SELECT id FROM meetings WHERE id=?", (meeting_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Meeting not found")
        conn.execute("DELETE FROM decision_evolution WHERE decision_id IN (SELECT id FROM decisions WHERE meeting_id=?)", (meeting_id,))
        conn.execute("DELETE FROM decisions WHERE meeting_id=?", (meeting_id,))
        conn.execute("DELETE FROM action_items WHERE meeting_id=?", (meeting_id,))
        conn.execute("DELETE FROM topics WHERE meeting_id=?", (meeting_id,))
        conn.execute("DELETE FROM meetings WHERE id=?", (meeting_id,))
    return {"deleted": meeting_id}


@app.get("/api/meetings/{meeting_id}")
def get_meeting(meeting_id: str):
    with tx() as conn:
        m = conn.execute("SELECT * FROM meetings WHERE id=?", (meeting_id,)).fetchone()
        if not m:
            raise HTTPException(status_code=404, detail="Meeting not found")
        meeting = dict(m)
        meeting["participants"] = json.loads(meeting["participants"] or "[]")
        meeting["decisions"] = [dict(r) for r in conn.execute(
            "SELECT * FROM decisions WHERE meeting_id=? ORDER BY created_at", (meeting_id,)).fetchall()]
        meeting["action_items"] = [dict(r) for r in conn.execute(
            "SELECT * FROM action_items WHERE meeting_id=? ORDER BY created_at", (meeting_id,)).fetchall()]
        meeting["topics"] = [dict(r) for r in conn.execute(
            "SELECT * FROM topics WHERE meeting_id=? ORDER BY mention_count DESC, name", (meeting_id,)).fetchall()]
    return meeting


@app.get("/api/meetings/{meeting_id}/summary")
def meeting_summary(meeting_id: str):
    with tx() as conn:
        row = conn.execute("SELECT transcript, summary FROM meetings WHERE id=?", (meeting_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Meeting not found")
        if row["summary"]:
            return {"summary": row["summary"]}
    extraction = extractor.extract(row["transcript"], use_gemini=bool(os.getenv("GEMINI_API_KEY")))
    summary = extraction.get("summary", "")
    with tx() as conn:
        conn.execute("UPDATE meetings SET summary=?, updated_at=? WHERE id=?", (summary, now_iso(), meeting_id))
    return {"summary": summary}


@app.get("/api/meetings/{meeting_id}/timeline")
def meeting_timeline(meeting_id: str):
    with tx() as conn:
        if not conn.execute("SELECT id FROM meetings WHERE id=?", (meeting_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Meeting not found")
        decisions = [dict(r) for r in conn.execute(
            "SELECT * FROM decisions WHERE meeting_id=? ORDER BY created_at", (meeting_id,)).fetchall()]
        for d in decisions:
            d["evolution"] = [dict(r) for r in conn.execute(
                "SELECT * FROM decision_evolution WHERE decision_id=? ORDER BY timestamp", (d["id"],)).fetchall()]
    return {"decisions": decisions}


@app.post("/api/chat")
def chat(msg: ChatIn):
    with tx() as conn:
        row = conn.execute("SELECT title, transcript, summary, participants FROM meetings WHERE id=?", (msg.meeting_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Meeting not found")
        decisions = [dict(r) for r in conn.execute(
            "SELECT * FROM decisions WHERE meeting_id=? ORDER BY created_at", (msg.meeting_id,)).fetchall()]
        for d in decisions:
            d["evolution"] = [dict(r) for r in conn.execute(
                "SELECT * FROM decision_evolution WHERE decision_id=? ORDER BY timestamp", (d["id"],)).fetchall()]
        action_items = [dict(r) for r in conn.execute(
            "SELECT * FROM action_items WHERE meeting_id=? ORDER BY created_at", (msg.meeting_id,)).fetchall()]
        participants = json.loads(row["participants"] or "[]") if row["participants"] else []
        topics = [dict(r) for r in conn.execute(
            "SELECT * FROM topics WHERE meeting_id=? ORDER BY mention_count DESC, name", (msg.meeting_id,)).fetchall()]

    context = {
        "title": row["title"],
        "transcript": row["transcript"],
        "summary": row["summary"] or "",
        "decisions": decisions,
        "action_items": action_items,
        "participants": participants,
        "topics": topics,
    }

    answer = extractor.answer_question(
        msg.question, context,
        history=msg.history or [],
        use_gemini=bool(os.getenv("GEMINI_API_KEY")),
    )
    return {"answer": answer}


@app.get("/api/graph")
def knowledge_graph(meeting_id: Optional[str] = Query(None)):
    nodes, edges = extractor.build_graph(meeting_id)
    return {"nodes": nodes, "edges": edges}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)