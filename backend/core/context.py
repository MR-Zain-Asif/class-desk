"""Stateless student_context schema, priority truncation (~12k chars), and prompt rendering."""

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, Field


class ExamItem(BaseModel):
    title: str
    date: str


class StudentProfile(BaseModel):
    name: str | None = None
    level: str | None = None
    goals: list[str] = Field(default_factory=list)
    language: str | None = None
    exams: list[ExamItem] = Field(default_factory=list)


class TodayInfo(BaseModel):
    date: str | None = None
    timezone: str | None = None


class TaskContextItem(BaseModel):
    id: str | None = None
    title: str
    dueAt: str | None = None
    priority: str | None = None
    createdAt: str | None = None
    completedAt: str | None = None


class TasksContext(BaseModel):
    open: list[TaskContextItem] = Field(default_factory=list)
    overdue: list[TaskContextItem] = Field(default_factory=list)
    completed_recent: list[TaskContextItem] = Field(default_factory=list)


class QuizAttemptItem(BaseModel):
    topic: str
    difficulty: str | None = None
    score: int
    total: int
    percent: float | None = None
    finishedAt: str | None = None
    durationSec: int | None = None


class QuizzesContext(BaseModel):
    attempts: list[QuizAttemptItem] = Field(default_factory=list)
    topic_accuracy: dict[str, float] = Field(default_factory=dict)
    weak_topics: list[str] = Field(default_factory=list)
    strong_topics: list[str] = Field(default_factory=list)


class ActivityDigest(BaseModel):
    tasks_created: int = 0
    tasks_completed: int = 0
    quizzes_taken: int = 0
    study_minutes: int = 0
    notes_created: int = 0
    cards_reviewed: int = 0
    events: list[str] = Field(default_factory=list)


class MemoryItem(BaseModel):
    id: str | None = None
    text: str
    createdAt: str | None = None
    type: str | None = None


class ChatSummaryItem(BaseModel):
    title: str
    date: str | None = None
    topics: list[str] = Field(default_factory=list)
    summary: str


class NoteIndexItem(BaseModel):
    title: str
    tags: list[str] = Field(default_factory=list)


class FlashcardsContext(BaseModel):
    due_count: int = 0
    weak_decks: list[str] = Field(default_factory=list)


class ScheduleContextItem(BaseModel):
    name: str
    timing: str


class StudentContext(BaseModel):
    """Full client-supplied student context (stateless, never persisted on server)."""

    profile: StudentProfile | None = None
    today: TodayInfo | None = None
    tasks: TasksContext | None = None
    quizzes: QuizzesContext | None = None
    activity_digest: ActivityDigest | None = None
    memories: list[MemoryItem] = Field(default_factory=list)
    chat_summaries: list[ChatSummaryItem] = Field(default_factory=list)
    notes_index: list[NoteIndexItem] = Field(default_factory=list)
    flashcards: FlashcardsContext | None = None
    schedule: list[ScheduleContextItem] = Field(default_factory=list)


@dataclass
class RuntimeContext:
    """Per-request runtime context injected into LangChain v1 tools."""

    student_context: StudentContext = field(default_factory=StudentContext)
    client_actions: list[dict[str, Any]] = field(default_factory=list)


def _parse_date(raw: str | None) -> date | None:
    if not raw:
        return None
    try:
        return datetime.fromisoformat(raw.replace("Z", "+00:00")).date()
    except Exception:
        try:
            return date.fromisoformat(raw[:10])
        except Exception:
            return None


def relative_date_label(raw: str | None, ref_date: date | None) -> str:
    """Format an ISO date with relative phrasing like '2026-12-14 (2 days ago)'."""
    if not raw:
        return "unknown date"
    parsed = _parse_date(raw)
    if not parsed or not ref_date:
        return raw
    delta = (parsed - ref_date).days
    if delta == 0:
        return f"{parsed.isoformat()} (today)"
    if delta == -1:
        return f"{parsed.isoformat()} (yesterday)"
    if delta == 1:
        return f"{parsed.isoformat()} (tomorrow)"
    if delta < 0:
        return f"{parsed.isoformat()} ({abs(delta)} days ago)"
    return f"{parsed.isoformat()} (in {delta} days)"


def render_student_context(
    ctx: StudentContext | None, max_chars: int = 12000
) -> str:
    """Render StudentContext in priority order, capped at ~12k characters."""
    if ctx is None:
        return "What you know about this student:\n- No student context was supplied."

    ref_date = _parse_date(ctx.today.date) if ctx.today else date.today()
    sections: list[str] = []

    # 1. Profile
    if ctx.profile:
        p = ctx.profile
        parts = ["[Profile]"]
        if p.name:
            parts.append(f"Name: {p.name}")
        if p.level:
            parts.append(f"Level: {p.level}")
        if p.language:
            parts.append(f"Preferred language: {p.language}")
        if p.goals:
            parts.append(f"Goals: {', '.join(p.goals)}")
        if p.exams:
            exam_strs = [
                f"{e.title} on {relative_date_label(e.date, ref_date)}"
                for e in p.exams
            ]
            parts.append(f"Upcoming exams: {'; '.join(exam_strs)}")
        sections.append("\n".join(parts))

    # 2. Today
    if ctx.today and (ctx.today.date or ctx.today.timezone):
        sections.append(
            f"[Today]\nDate: {ctx.today.date or 'unknown'}, Timezone: {ctx.today.timezone or 'UTC'}"
        )

    # 3. Tasks
    if ctx.tasks:
        t_lines = ["[Tasks]"]
        if ctx.tasks.overdue:
            t_lines.append(
                "Overdue: "
                + "; ".join(
                    f"{t.title} (due {relative_date_label(t.dueAt, ref_date)})"
                    for t in ctx.tasks.overdue
                )
            )
        if ctx.tasks.open:
            t_lines.append(
                "Open: "
                + "; ".join(
                    f"{t.title}"
                    + (f" (due {relative_date_label(t.dueAt, ref_date)})" if t.dueAt else "")
                    for t in ctx.tasks.open
                )
            )
        if ctx.tasks.completed_recent:
            t_lines.append(
                "Completed recently: "
                + "; ".join(
                    f"{t.title} (completed {relative_date_label(t.completedAt, ref_date)})"
                    for t in ctx.tasks.completed_recent
                )
            )
        sections.append("\n".join(t_lines))

    # 4. Quizzes
    if ctx.quizzes:
        q_lines = ["[Quizzes]"]
        for a in ctx.quizzes.attempts[:10]:
            pct = (
                f"{a.percent:.0f}%"
                if a.percent is not None
                else f"{(a.score / max(a.total, 1)) * 100:.0f}%"
            )
            q_lines.append(
                f"- {a.topic}: {a.score}/{a.total} ({pct}) on {relative_date_label(a.finishedAt, ref_date)}"
            )
        if ctx.quizzes.weak_topics:
            q_lines.append(f"Weak topics: {', '.join(ctx.quizzes.weak_topics)}")
        if ctx.quizzes.strong_topics:
            q_lines.append(f"Strong topics: {', '.join(ctx.quizzes.strong_topics)}")
        sections.append("\n".join(q_lines))

    # 5. Activity digest
    if ctx.activity_digest:
        ad = ctx.activity_digest
        ad_lines = [
            "[Last 7 Days Activity]",
            (
                f"Tasks created: {ad.tasks_created}, completed: {ad.tasks_completed}, "
                f"quizzes: {ad.quizzes_taken}, study minutes: {ad.study_minutes}, "
                f"notes: {ad.notes_created}, cards reviewed: {ad.cards_reviewed}"
            ),
        ]
        if ad.events:
            ad_lines.append("Key events: " + "; ".join(ad.events[:10]))
        sections.append("\n".join(ad_lines))

    # 6. Memories
    if ctx.memories:
        m_lines = ["[Memories]"]
        for m in ctx.memories:
            m_lines.append(
                f"- {m.text} ({relative_date_label(m.createdAt, ref_date)})"
            )
        sections.append("\n".join(m_lines))

    # 7. Chat summaries
    if ctx.chat_summaries:
        c_lines = ["[Past Chats]"]
        for c in ctx.chat_summaries:
            c_lines.append(
                f"- {c.title} ({relative_date_label(c.date, ref_date)}): {c.summary}"
            )
        sections.append("\n".join(c_lines))

    # 8. Notes index
    if ctx.notes_index:
        n_lines = ["[Notes Index]"]
        for n in ctx.notes_index:
            tags = f" [{', '.join(n.tags)}]" if n.tags else ""
            n_lines.append(f"- {n.title}{tags}")
        sections.append("\n".join(n_lines))

    # 9. Flashcards
    if ctx.flashcards:
        f_lines = [
            f"[Flashcards]\nDue count: {ctx.flashcards.due_count}, Weak decks: {', '.join(ctx.flashcards.weak_decks) or 'none'}"
        ]
        sections.append("\n".join(f_lines))

    # 10. Schedule
    if ctx.schedule:
        s_lines = ["[Schedule]"]
        for s in ctx.schedule:
            s_lines.append(f"- {s.name}: {s.timing}")
        sections.append("\n".join(s_lines))

    header = "What you know about this student:\n"
    if not sections:
        return header + "- No student context details were provided."

    result = header
    for sec in sections:
        candidate = result + sec + "\n\n"
        if len(candidate) > max_chars:
            remaining = max_chars - len(result) - 20
            if remaining > 40:
                result += sec[:remaining] + "...\n"
            break
        result = candidate
    return result.strip()
