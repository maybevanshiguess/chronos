"""Chronos smart extractor: local rule/NLP with optional Gemini fallback.

Works out of the box with zero API keys. If GEMINI_API_KEY is set, Google
Gemini (free tier) is used for summarization, structured extraction, and
chat Q&A; otherwise everything runs locally with regex/rule-based NLP.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple

from db import get_conn, tx

SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9\"“(])")
STOPWORDS = set("""
a an and are as at be but by for if in into is it its of on or so the to was
were will with your you we our us this that these those have has had not no
nor just can could should would might may must about like from into through
during before after between over under again further then once here there
when where why how all any both each few more most other some such own same
she he him her his theirs ours yours its
""".split())

DECISION_KEYWORDS = [
    "decided", "decision", "agreed", "agreement", "resolved", "resolution",
    "confirmed", "concluded", "we will", "we are going to", "it is decided",
    "move forward", "going forward", "approved", "approve", "greenlit",
    "finalized", "settled", "determined", "vote", "voted",
    "switch to", "implement", "introduced", "introduce", "adopt",
    "establish", "cap at", "limit of", "set a", "add ",
]
ACTION_KEYWORDS = [
    "action item", "action:", "todo", "to-do", "follow up", "follow-up",
    "owner:", "assigned to", "responsible for", "will ", "needs to",
    "should ", "must ", "task", "deliverable", "next step", "owner is",
]
PERSON_RE = re.compile(r"\b([A-Z][a-z]+(?:\s[A-Z][a-z]+){1,2})\b")
DATE_RE = re.compile(
    r"\b("
    r"\d{1,2}[-/]\d{1,2}[-/]\d{2,4}"
    r"|\d{4}[-/]\d{1,2}[-/]\d{1,2}"
    r"|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}"
    r"|\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b"
    r")\b",
    re.I,
)


def _sentences(text: str) -> List[str]:
    text = re.sub(r"\s+", " ", text).strip()
    return [p.strip() for p in SENTENCE_SPLIT.split(text) if len(p.strip()) > 2]


def _dedupe(texts: List[str]) -> List[str]:
    seen, out = set(), []
    for t in texts:
        key = re.sub(r"\W+", " ", t.lower()).strip()
        if key and key not in seen:
            seen.add(key)
            out.append(t)
    return out


def _decision_sentences(transcript: str) -> List[str]:
    """Extract decision statements and split common coordinated decision lists."""
    candidates: List[str] = []
    split_actions = re.compile(
        r",\s*(?:and\s+)?(?=(?:set|add|implement|switch|adopt|introduce|"
        r"establish|cap|limit|start|stop|move|create|require)\b)",
        re.I,
    )
    decision_starts = re.compile(
        r"\b(?:decided(?:\s+to)?|agreed(?:\s+to)?|approved|resolved(?:\s+to)?|"
        r"confirmed|we will|we are going to|going forward)\b",
        re.I,
    )

    for sentence in _sentences(transcript):
        lower = sentence.lower()
        if not any(keyword in lower for keyword in DECISION_KEYWORDS):
            continue

        # Drop unrelated lead-in text before an explicit decision phrase.
        start = decision_starts.search(sentence)
        relevant = sentence[start.start():] if start else sentence
        candidates.extend(
            part.strip(" ,;")
            for part in split_actions.split(relevant)
            if part.strip(" ,;")
        )

    return _dedupe(candidates)


def extract_participants(transcript: str) -> List[str]:
    return sorted({m.group(1) for m in PERSON_RE.finditer(transcript)})


def _extract_topics(transcript: str) -> List[Dict[str, Any]]:
    candidates = re.findall(r"\b[A-Z][a-z]+(?:\s[A-Z][a-z]+){0,2}\b", transcript)
    freq: Dict[str, int] = {}
    for c in candidates:
        if any(w in STOPWORDS for w in c.lower().split()):
            continue
        freq[c.lower()] = freq.get(c.lower(), 0) + 1
    ranked = sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))
    return [{"name": name.title(), "mention_count": n} for name, n in ranked[:10]]


def _build_summary(sents, decisions, action_items, transcript):
    if not sents:
        return "No content to summarize."
    parts = [f"Overview: {sents[0]}"]
    if decisions:
        parts.append("Key decisions: " + "; ".join(d["text"] for d in decisions[:5]))
    if action_items:
        parts.append("Action items: " + "; ".join(a["text"] for a in action_items[:5]))
    if len(sents) > 1 and sents[-1] != sents[0]:
        parts.append(f"Closing note: {sents[-1]}")
    return " ".join(parts)


def _extract_local(transcript: str) -> Dict[str, Any]:
    sents = _sentences(transcript)

    decisions = [
        {"text": t, "stage": "proposed"}
        for t in _decision_sentences(transcript)
    ]

    action_items = []
    for s in sents:
        ls = s.lower()
        if any(k in ls for k in ACTION_KEYWORDS):
            owner = None
            m = re.search(
                r"(?:owner|assigned to|responsible for)\s*:?\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)", s
            )
            if m:
                owner = m.group(1)
            else:
                pm = PERSON_RE.search(s)
                if pm:
                    owner = pm.group(1)
            due = None
            dm = DATE_RE.search(s)
            if dm:
                due = dm.group(1)
            action_items.append({"text": s, "owner": owner, "due_date": due, "status": "pending"})

    return {
        "summary": _build_summary(sents, decisions, action_items, transcript),
        "decisions": decisions,
        "action_items": action_items,
        "topics": _extract_topics(transcript),
        "people": extract_participants(transcript),
    }


def _extract_with_gemini(transcript: str) -> Optional[Dict[str, Any]]:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None
    try:
        import google.generativeai as genai
    except Exception:
        return None
    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        prompt = f"""You are a meeting-assistant AI. Extract structured data from this transcript and return ONLY valid JSON (no markdown fences) with keys: summary (<=4 sentences), decisions (list of strings), action_items (list of {{text, owner, due_date, status}}), topics (list of {{name, mention_count}}), people (list of strings).

Transcript:
{transcript[:12000]}"""
        resp = model.generate_content(prompt)
        text = (resp.text or "").strip()
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.I)
        text = re.sub(r"\s*```$", "", text)
        data = json.loads(text)
        return {
            "summary": data.get("summary", ""),
            "decisions": [
                {"text": d if isinstance(d, str) else d.get("text", ""), "stage": "proposed"}
                for d in data.get("decisions", [])
            ],
            "action_items": data.get("action_items", []),
            "topics": data.get("topics", []),
            "people": data.get("people", []),
        }
    except Exception:
        return None


def extract(transcript: str, use_gemini: bool = False) -> Dict[str, Any]:
    if use_gemini:
        result = _extract_with_gemini(transcript)
        if result:
            return result
    return _extract_local(transcript)


def _detect_question_type(question: str) -> str:
    q = question.lower()
    if any(k in q for k in ["decision", "decided", "key decision", "decisions made"]):
        return "decisions"
    if any(k in q for k in ["owner", "responsible", "who", "by when", "deadline", "action item", "assignee", "responsibilities"]):
        return "owner"
    if any(k in q for k in ["why", "reason", "rationale"]):
        return "why"
    if any(k in q for k in ["topic", "discussed", "talk about", "subject"]):
        return "topics"
    return "general"


def _local_answer(question: str, context: Dict[str, Any], history: List[Dict[str, str]] = None) -> str:
    transcript = context.get("transcript", "")
    summary = context.get("summary", "")
    decisions = context.get("decisions", [])
    action_items = context.get("action_items", [])
    participants = context.get("participants", [])
    topics = context.get("topics", [])

    # Combine keywords from current question and recent history for follow-up support
    qwords = {w for w in re.findall(r"\w+", question.lower()) if w not in STOPWORDS and len(w) > 2}
    if history:
        # Use the last user message from history to resolve pronouns/follow-ups
        for h in reversed(history):
            if h.get("role") == "user":
                hwords = {w for w in re.findall(r"\w+", h.get("text", "").lower()) if w not in STOPWORDS and len(w) > 2}
                qwords = qwords | hwords
                break

    q_type = _detect_question_type(question)



    # --- Decisions question: merge stored decisions with transcript evidence ---
    if q_type == "decisions":
        merged: List[Dict[str, Any]] = []
        existing_texts = set()
        existing_token_sets = []

        # Normalize stored decisions; support both dict and string records.
        for item in decisions:
            if isinstance(item, str):
                text = item.strip()
                record = {"text": text, "stage": "proposed"}
            elif isinstance(item, dict):
                text = str(item.get("text", "")).strip()
                record = dict(item)
                record["text"] = text
                record.setdefault("stage", "proposed")
            else:
                continue

            key = re.sub(r"\W+", " ", text.lower()).strip()
            if text and key and key not in existing_texts:
                existing_texts.add(key)
                merged.append(record)
                existing_token_sets.append(
                    {word for word in re.findall(r"\w+", text.lower()) if word not in STOPWORDS}
                )

        # Recover transcript decisions, avoiding near-duplicates of stored decisions.
        transcript_candidates = _decision_sentences(transcript)
        for text in _dedupe(transcript_candidates):
            key = re.sub(r"\W+", " ", text.lower()).strip()
            tokens = {word for word in re.findall(r"\w+", text.lower()) if word not in STOPWORDS}
            near_duplicate = any(
                len(tokens & previous) / max(1, min(len(tokens), len(previous))) >= 0.7
                for previous in existing_token_sets
            )
            if text and key and key not in existing_texts and not near_duplicate:
                existing_texts.add(key)
                existing_token_sets.append(tokens)
                merged.append({"text": text, "stage": "proposed"})

        if merged:
            parts = ["Key decisions made in this meeting:"]
            for index, decision in enumerate(merged, 1):
                parts.append(f"  {index}. {decision['text']}")
            return "\n".join(parts)

        return (
            "I couldn't find any clear decisions in the meeting transcript. "
            "Try asking about action items, owners, dates, or topics discussed."
        )

    # --- Owner / deadline / responsibility question ---
    if q_type == "owner" and action_items:
        person_match = PERSON_RE.search(question)
        target_owner = person_match.group(1) if person_match else None

        if target_owner:
            matching = [a for a in action_items if a.get("owner") and target_owner.lower() in a["owner"].lower()]
        else:
            matching = action_items

        if matching:
            parts = ["Action items:"]
            for a in matching:
                owner = a.get("owner") or "unassigned"
                due = a.get("due_date") or "no deadline"
                status = a.get("status", "pending")
                parts.append(f"  • {a['text']} — Owner: {owner}, Due: {due}, Status: {status}")
            return "\n".join(parts)

    # --- Why / rationale question: use decision evolution history ---
    if q_type == "why" and decisions:
        best_decision = None
        best_score = 0
        for d in decisions:
            dw = {w for w in re.findall(r"\w+", d["text"].lower()) if w not in STOPWORDS and len(w) > 2}
            score = len(qwords & dw)
            for evo in d.get("evolution", []):
                ew = {w for w in re.findall(r"\w+", evo.get("text", "").lower()) if w not in STOPWORDS and len(w) > 2}
                score += len(qwords & ew)
            if score > best_score:
                best_score = score
                best_decision = d

        if best_decision and best_score > 0:
            parts = [f"Why: {best_decision['text']}"]
            for evo in best_decision.get("evolution", []):
                actor = evo.get("actor") or "system"
                ts = evo.get("timestamp", "")
                parts.append(f"  • {evo['stage']} — {evo['text']} (by {actor}, {ts})")
            return "\n".join(parts)

    # --- Topics question ---
    if q_type == "topics" and topics:
        parts = ["Topics discussed:"]
        for t in topics[:8]:
            parts.append(f"  • {t['name']} (mentioned {t.get('mention_count', 1)}x)")
        return "\n".join(parts)

    # --- Fallback: keyword overlap on transcript sentences (original behavior, expanded cap) ---
    pool = _sentences(transcript)
    if summary:
        pool.append(summary)
    scored = []
    for s in pool:
        sw = {w for w in re.findall(r"\w+", s.lower()) if w not in STOPWORDS}
        score = len(qwords & sw)
        if score > 0:
            scored.append((score, s))
    scored.sort(key=lambda x: x[0], reverse=True)
    top = [s for _, s in scored[:6]]
    if top:
        return "Based on the transcript: " + " ".join(top)

    return ("I couldn't find a direct answer in the meeting transcript. "
            "Try asking about decisions, action items, owners, dates, or topics discussed.")


def _gemini_answer(question: str, context: Dict[str, Any], history: List[Dict[str, str]] = None) -> Optional[str]:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")

        transcript = context.get("transcript", "")
        summary = context.get("summary", "")
        decisions = context.get("decisions", [])
        action_items = context.get("action_items", [])
        participants = context.get("participants", [])
        topics = context.get("topics", [])

        # Build structured context for the prompt
        context_parts = [f"Meeting title: {context.get('title', '')}",
                         f"Meeting summary: {summary}"]
        if decisions:
            context_parts.append("Decisions:\n" + "\n".join(
                f"- {d['text']} (stage: {d.get('stage', 'proposed')})" for d in decisions))
        if action_items:
            context_parts.append("Action items:\n" + "\n".join(
                f"- {a['text']} (owner: {a.get('owner') or 'unassigned'}, due: {a.get('due_date') or 'no deadline'}, status: {a.get('status', 'pending')})"
                for a in action_items))
        if participants:
            context_parts.append("Participants: " + ", ".join(participants))
        if topics:
            context_parts.append("Topics: " + ", ".join(t["name"] for t in topics[:10]))

        # Include recent conversation history for follow-up awareness
        if history:
            hist_lines = []
            for h in history[-6:]:
                role = h.get("role", "user")
                text = h.get("text", "")
                hist_lines.append(f"{role.capitalize()}: {text}")
            context_parts.append("Recent conversation:\n" + "\n".join(hist_lines))

        structured_context = "\n\n".join(context_parts)

        prompt = f"""Answer the user's question using only the meeting context below. If the answer is not in the context, say so. Do not invent information.

{structured_context}

Meeting transcript:
{transcript[:12000]}

Question: {question}"""
        resp = model.generate_content(prompt)
        return (resp.text or "").strip() or None
    except Exception:
        return None


def answer_question(question: str, context: Dict[str, Any], history: List[Dict[str, str]] = None, use_gemini: bool = False) -> str:
    if use_gemini:
        ans = _gemini_answer(question, context, history=history)
        if ans:
            return ans
    return _local_answer(question, context, history=history)


GROUPS = {"meeting": "#4f46e5", "person": "#10b981", "decision": "#f59e0b", "topic": "#8b5cf6", "action": "#ef4444"}


def build_graph(meeting_id: Optional[str] = None) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    nodes: List[Dict[str, Any]] = []
    edges: List[Dict[str, Any]] = []
    seen: set = set()

    def add_node(nid: str, label: str, kind: str):
        if nid in seen:
            return
        seen.add(nid)
        nodes.append({"id": nid, "label": label[:60], "group": kind, "color": GROUPS.get(kind, "#64748b")})

    def add_edge(frm: str, to: str, label: str = ""):
        edges.append({"from": frm, "to": to, "label": label, "arrows": "to"})

    with tx() as conn:
        if meeting_id:
            meetings = [dict(r) for r in conn.execute("SELECT * FROM meetings WHERE id=?", (meeting_id,)).fetchall()]
        else:
            meetings = [dict(r) for r in conn.execute("SELECT * FROM meetings ORDER BY created_at DESC LIMIT 8").fetchall()]

        for m in meetings:
            mid = m["id"]
            add_node(mid, m["title"], "meeting")
            for p in json.loads(m["participants"] or "[]"):
                add_node(f"p:{p}", p, "person")
                add_edge(mid, f"p:{p}", "attended")
            for t in conn.execute("SELECT * FROM topics WHERE meeting_id=?", (mid,)).fetchall():
                add_node(f"t:{t['id']}", t["name"], "topic")
                add_edge(mid, f"t:{t['id']}", "discussed")
            for d in conn.execute("SELECT * FROM decisions WHERE meeting_id=?", (mid,)).fetchall():
                add_node(f"d:{d['id']}", d["text"], "decision")
                add_edge(mid, f"d:{d['id']}", "decided")
                for e in conn.execute(
                    "SELECT * FROM decision_evolution WHERE decision_id=? ORDER BY timestamp", (d["id"],)
                ).fetchall():
                    actor = e["actor"] or "system"
                    add_node(f"a:{actor}", actor, "person")
                    add_edge(f"d:{d['id']}", f"a:{actor}", f"evolved → {e['stage']}")
            for a in conn.execute("SELECT * FROM action_items WHERE meeting_id=?", (mid,)).fetchall():
                add_node(f"ai:{a['id']}", a["text"], "action")
                add_edge(mid, f"ai:{a['id']}", "action item")
                if a["owner"]:
                    add_node(f"p:{a['owner']}", a["owner"], "person")
                    add_edge(f"p:{a['owner']}", f"ai:{a['id']}", "owner")
    return nodes, edges