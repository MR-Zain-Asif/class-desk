"""Stateless LangChain v1 tools reading from ToolRuntime[RuntimeContext] and emitting client_actions."""

from datetime import date, datetime
from typing import Any

from langchain.tools import ToolRuntime, tool

from core.context import RuntimeContext, relative_date_label

DEFAULT_SCHEDULE: dict[str, str] = {
    "LangChain": "Sat, 3-6 PM",
    "Python Basics": "Mon & Wed, 6-8 PM",
    "Prompt Engineering": "Tue, 5-7 PM",
    "RAG & Vector Databases": "Thu, 6-8 PM",
    "FastAPI & Deployment": "Sun, 2-5 PM",
}

DEFAULT_GLOSSARY: dict[str, str] = {
    "Agent": "An AI system that uses an LLM to decide which tools to call and in what order to complete a goal.",
    "Agentic AI": "AI systems built around autonomous agents that plan steps, invoke tools, maintain memory, and iterate toward a goal.",
    "Tool": "A Python function exposed to an LLM with a name, schema, and docstring so the model can fetch real data or take actions.",
    "Checkpointer": "A persistence layer that saves agent state per thread_id for multi-turn memory.",
    "RAG": "Retrieval-Augmented Generation: fetching relevant external documents and passing them to the LLM before generating an answer.",
    "SSE": "Server-Sent Events: a one-way HTTP streaming protocol used to push tokens and tool events from backend to browser.",
    "Structured Output": "Forcing an LLM agent to return data matching a strict Pydantic schema (e.g. StudyPlan or Quiz).",
    "Embedding": "A numerical vector representation of text used to measure semantic similarity in vector databases.",
    "Prompt": "The instructions and context provided to a language model to guide its response.",
}


def _ref_date(runtime: ToolRuntime[RuntimeContext]) -> date:
    raw = (
        runtime.context.student_context.today.date
        if runtime.context.student_context.today
        else None
    )
    if raw:
        try:
            return datetime.fromisoformat(raw.replace("Z", "+00:00")).date()
        except Exception:
            try:
                return date.fromisoformat(raw[:10])
            except Exception:
                pass
    return date.today()


def _parse_iso_date(raw: str | None) -> date | None:
    if not raw:
        return None
    try:
        return datetime.fromisoformat(raw.replace("Z", "+00:00")).date()
    except Exception:
        try:
            return date.fromisoformat(raw[:10])
        except Exception:
            return None


def _queue_action(
    runtime: ToolRuntime[RuntimeContext], action_type: str, payload: dict[str, Any]
) -> None:
    runtime.context.client_actions.append({"type": action_type, "payload": payload})


@tool
def course_schedule(runtime: ToolRuntime[RuntimeContext], course_name: str = "") -> str:
    """Look up class timings from the student's schedule or default course catalog.

    Args:
        course_name: Optional course name filter (e.g. 'LangChain'). Leave empty for all courses.
    """
    try:
        ctx_sched = runtime.context.student_context.schedule
        merged: dict[str, str] = dict(DEFAULT_SCHEDULE)
        for item in ctx_sched:
            merged[item.name] = item.timing

        query = course_name.strip().lower()
        if not query:
            return "\n".join(f"{name}: {timing}" for name, timing in merged.items())
        matches = [
            f"{name}: {timing}" for name, timing in merged.items() if query in name.lower()
        ]
        if matches:
            return "\n".join(matches)
        return f"No course matching '{course_name}'. Available: {', '.join(merged.keys())}"
    except Exception as exc:
        return f"Error reading schedule: {exc}"


@tool
def define_term(term: str) -> str:
    """Look up the definition of an AI or programming term in the official glossary.

    Args:
        term: The term to define (e.g. 'RAG', 'Agentic AI').
    """
    try:
        query = term.strip().lower()
        if not query:
            return "Please provide a term to look up."
        for key, meaning in DEFAULT_GLOSSARY.items():
            if key.lower() == query:
                return f"{key}: {meaning}"
        for key, meaning in DEFAULT_GLOSSARY.items():
            if query in key.lower():
                return f"{key}: {meaning}"
        return "Not in glossary"
    except Exception as exc:
        return f"Error looking up term: {exc}"


@tool
def study_hours(topics: int, hours_per_topic: float) -> str:
    """Calculate total study hours needed for topics and hours per topic.

    Args:
        topics: Number of topics (must be positive).
        hours_per_topic: Hours per topic (must be positive).
    """
    try:
        if topics <= 0 or hours_per_topic <= 0:
            return "Both topics and hours_per_topic must be greater than 0."
        total = round(topics * hours_per_topic, 2)
        return f"{topics} topics x {hours_per_topic} hours/topic = {total} total hours"
    except Exception as exc:
        return f"Error calculating study hours: {exc}"


@tool
def get_tasks(runtime: ToolRuntime[RuntimeContext], filter: str = "open") -> str:
    """Read the student's tasks from the supplied student_context.

    Args:
        filter: One of 'open', 'overdue', 'done', or 'due_this_week'.
    """
    try:
        tasks = runtime.context.student_context.tasks
        if not tasks:
            return "I don't have any tasks recorded in your context."
        ref = _ref_date(runtime)
        mode = filter.strip().lower()

        if mode == "overdue":
            items = tasks.overdue
        elif mode == "done":
            items = tasks.completed_recent
        elif mode == "due_this_week":
            items = []
            for t in tasks.open:
                d = _parse_iso_date(t.dueAt)
                if d and 0 <= (d - ref).days <= 7:
                    items.append(t)
        else:
            items = tasks.open

        if not items:
            return f"No {mode} tasks recorded."

        lines: list[str] = []
        for t in items:
            date_str = t.completedAt if mode == "done" else t.dueAt
            rel = relative_date_label(date_str, ref) if date_str else "no date"
            lines.append(f"- {t.title} ({rel})")
        return "\n".join(lines)
    except Exception as exc:
        return f"Error reading tasks: {exc}"


@tool
def get_quiz_results(
    runtime: ToolRuntime[RuntimeContext],
    topic: str | None = None,
    days_back: int | None = None,
) -> str:
    """Read the student's quiz attempts and scores from student_context.

    Args:
        topic: Optional topic filter.
        days_back: Optional number of days back from today.
    """
    try:
        quizzes = runtime.context.student_context.quizzes
        if not quizzes or not quizzes.attempts:
            return "I don't have any quiz results recorded."
        ref = _ref_date(runtime)
        matches = []
        for a in quizzes.attempts:
            if topic and topic.strip().lower() not in a.topic.lower():
                continue
            if days_back is not None and a.finishedAt:
                d = _parse_iso_date(a.finishedAt)
                if d and (ref - d).days > days_back:
                    continue
            pct = (
                f"{a.percent:.0f}%"
                if a.percent is not None
                else f"{(a.score / max(a.total, 1)) * 100:.0f}%"
            )
            matches.append(
                f"- {a.topic}: {a.score}/{a.total} ({pct}) on {relative_date_label(a.finishedAt, ref)}"
            )
        if not matches:
            return "I don't have that recorded for the requested topic or timeframe."
        return "\n".join(matches)
    except Exception as exc:
        return f"Error reading quiz results: {exc}"


@tool
def get_progress(runtime: ToolRuntime[RuntimeContext], days_back: int = 7) -> str:
    """Summarize the student's recent study activity digest from student_context.

    Args:
        days_back: Time window in days (default 7).
    """
    try:
        ad = runtime.context.student_context.activity_digest
        if not ad:
            return "I don't have activity stats recorded yet."
        return (
            f"Last {days_back} days: {ad.study_minutes} study minutes, "
            f"{ad.tasks_completed}/{ad.tasks_created} tasks completed, "
            f"{ad.quizzes_taken} quizzes taken, {ad.notes_created} notes created, "
            f"{ad.cards_reviewed} flashcards reviewed."
        )
    except Exception as exc:
        return f"Error reading progress: {exc}"


@tool
def get_weak_topics(runtime: ToolRuntime[RuntimeContext]) -> str:
    """List the student's weak topics and due flashcard decks from student_context."""
    try:
        quizzes = runtime.context.student_context.quizzes
        flash = runtime.context.student_context.flashcards
        parts: list[str] = []
        if quizzes and quizzes.weak_topics:
            parts.append(f"Weak quiz topics: {', '.join(quizzes.weak_topics)}")
        if flash and flash.weak_decks:
            parts.append(f"Weak flashcard decks: {', '.join(flash.weak_decks)}")
        if not parts:
            return "I don't have any weak topics recorded yet."
        return "\n".join(parts)
    except Exception as exc:
        return f"Error reading weak topics: {exc}"


@tool
def get_exam_countdown(runtime: ToolRuntime[RuntimeContext]) -> str:
    """Calculate days remaining until each upcoming exam in student_context."""
    try:
        profile = runtime.context.student_context.profile
        if not profile or not profile.exams:
            return "I don't have any upcoming exams recorded."
        ref = _ref_date(runtime)
        lines = [
            f"- {e.title}: {relative_date_label(e.date, ref)}"
            for e in profile.exams
        ]
        return "\n".join(lines)
    except Exception as exc:
        return f"Error calculating exam countdown: {exc}"


@tool
def search_past_chats(runtime: ToolRuntime[RuntimeContext], query: str) -> str:
    """Search summaries of the student's past chats in student_context.

    Args:
        query: Keyword or topic to search for.
    """
    try:
        chats = runtime.context.student_context.chat_summaries
        if not chats:
            return "I don't have past chat summaries recorded."
        q = query.strip().lower()
        hits = [
            f"- {c.title} ({c.date or 'unknown date'}): {c.summary}"
            for c in chats
            if q in c.title.lower()
            or q in c.summary.lower()
            or any(q in t.lower() for t in c.topics)
        ]
        return "\n".join(hits) if hits else f"No past chats matching '{query}'."
    except Exception as exc:
        return f"Error searching past chats: {exc}"


@tool
def search_memories(runtime: ToolRuntime[RuntimeContext], query: str) -> str:
    """Search saved student memories in student_context.

    Args:
        query: Keyword to search for in memories.
    """
    try:
        memories = runtime.context.student_context.memories
        if not memories:
            return "I don't have any memories recorded yet."
        q = query.strip().lower()
        hits = [f"- [{m.id or 'mem'}] {m.text}" for m in memories if q in m.text.lower()]
        return "\n".join(hits) if hits else f"No memories matching '{query}'."
    except Exception as exc:
        return f"Error searching memories: {exc}"


@tool
def find_note(runtime: ToolRuntime[RuntimeContext], query: str) -> str:
    """Find matching note titles and tags in the student's notes_index.

    Args:
        query: Title or tag keyword.
    """
    try:
        notes = runtime.context.student_context.notes_index
        if not notes:
            return "I don't have any notes indexed."
        q = query.strip().lower()
        hits = [
            f"- {n.title} (tags: {', '.join(n.tags)})"
            for n in notes
            if q in n.title.lower() or any(q in t.lower() for t in n.tags)
        ]
        return "\n".join(hits) if hits else f"No notes matching '{query}'."
    except Exception as exc:
        return f"Error finding note: {exc}"


@tool
def add_task(
    runtime: ToolRuntime[RuntimeContext],
    title: str,
    due: str = "",
    priority: str = "medium",
) -> str:
    """Queue a client action to add a new study task on the student's device.

    Args:
        title: Task title (e.g. 'Revise agents').
        due: Optional due date or time (e.g. '2026-12-17' or 'tomorrow').
        priority: One of 'high', 'medium', or 'low'.
    """
    try:
        clean_title = title.strip()
        if not clean_title:
            return "Task title cannot be empty."
        _queue_action(
            runtime,
            "add_task",
            {"title": clean_title, "due": due.strip() or None, "priority": priority},
        )
        due_note = f" (due: {due.strip()})" if due.strip() else ""
        return f"Queued task '{clean_title}'{due_note}."
    except Exception as exc:
        return f"Error queueing add_task: {exc}"


@tool
def complete_task(runtime: ToolRuntime[RuntimeContext], id: str) -> str:
    """Queue a client action to mark a task as completed by id or title.

    Args:
        id: Task ID or title.
    """
    try:
        _queue_action(runtime, "complete_task", {"id": id.strip()})
        return f"Queued completion for task '{id.strip()}'."
    except Exception as exc:
        return f"Error queueing complete_task: {exc}"


@tool
def save_memory(
    runtime: ToolRuntime[RuntimeContext], text: str, type: str = "fact"
) -> str:
    """Queue a client action to save a helpful fact or preference about the student.

    Args:
        text: Concise fact to remember.
        type: One of 'fact', 'preference', or 'goal'.
    """
    try:
        _queue_action(
            runtime, "save_memory", {"text": text.strip(), "type": type.strip()}
        )
        return f"Queued memory to save: '{text.strip()}'."
    except Exception as exc:
        return f"Error queueing save_memory: {exc}"


@tool
def forget_memory(runtime: ToolRuntime[RuntimeContext], id: str) -> str:
    """Queue a client action to remove a saved memory by ID.

    Args:
        id: Memory ID to remove.
    """
    try:
        _queue_action(runtime, "forget_memory", {"id": id.strip()})
        return f"Queued removal of memory '{id.strip()}'."
    except Exception as exc:
        return f"Error queueing forget_memory: {exc}"


@tool
def create_flashcards(
    runtime: ToolRuntime[RuntimeContext], deck: str, cards: list[dict[str, str]]
) -> str:
    """Queue a client action to create flashcards in the student's browser.

    Args:
        deck: Deck or topic name.
        cards: List of objects with 'front' and 'back' keys.
    """
    try:
        _queue_action(
            runtime,
            "create_flashcards",
            {"deck": deck.strip(), "cards": cards},
        )
        return f"Queued {len(cards)} flashcards for deck '{deck.strip()}'."
    except Exception as exc:
        return f"Error queueing flashcards: {exc}"


@tool
def schedule_study_block(
    runtime: ToolRuntime[RuntimeContext],
    title: str,
    date: str,
    start_time: str,
    minutes: int = 60,
) -> str:
    """Queue a client action to schedule a study block on the student's device.

    Args:
        title: Study block title.
        date: Date string (e.g. '2026-12-17').
        start_time: Start time (e.g. '15:00').
        minutes: Duration in minutes.
    """
    try:
        _queue_action(
            runtime,
            "schedule_study_block",
            {
                "title": title.strip(),
                "date": date.strip(),
                "start_time": start_time.strip(),
                "minutes": minutes,
            },
        )
        return f"Queued study block '{title.strip()}' on {date.strip()} at {start_time.strip()} ({minutes}m)."
    except Exception as exc:
        return f"Error queueing study block: {exc}"


ALL_CHAT_TOOLS = [
    course_schedule,
    define_term,
    study_hours,
    get_tasks,
    get_quiz_results,
    get_progress,
    get_weak_topics,
    get_exam_countdown,
    search_past_chats,
    search_memories,
    find_note,
    add_task,
    complete_task,
    save_memory,
    forget_memory,
    create_flashcards,
    schedule_study_block,
]
