"""Tests for stateless student_context rendering and ~12k priority truncation."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from core.context import (  # noqa: E402
    ChatSummaryItem,
    ExamItem,
    MemoryItem,
    QuizAttemptItem,
    QuizzesContext,
    StudentContext,
    StudentProfile,
    TaskContextItem,
    TasksContext,
    TodayInfo,
    render_student_context,
)


def test_context_renders_relative_dates_and_priorities() -> None:
    ctx = StudentContext(
        profile=StudentProfile(
            name="Zain",
            level="Beginner",
            exams=[ExamItem(title="LangChain Midterm", date="2026-12-20")],
        ),
        today=TodayInfo(date="2026-12-16", timezone="Asia/Karachi"),
        tasks=TasksContext(
            completed_recent=[
                TaskContextItem(title="Finish RAG notes", completedAt="2026-12-14")
            ]
        ),
        quizzes=QuizzesContext(
            attempts=[
                QuizAttemptItem(
                    topic="Python Basics",
                    score=7,
                    total=10,
                    finishedAt="2026-12-12",
                )
            ]
        ),
    )
    rendered = render_student_context(ctx)
    assert "Zain" in rendered
    assert "in 4 days" in rendered
    assert "2 days ago" in rendered
    assert "4 days ago" in rendered
    assert "Python Basics: 7/10" in rendered


def test_context_truncates_at_12k_by_priority() -> None:
    ctx = StudentContext(
        profile=StudentProfile(name="Ali"),
        memories=[MemoryItem(id=f"m{i}", text="x" * 600) for i in range(40)],
        chat_summaries=[
            ChatSummaryItem(title=f"Chat {i}", summary="y" * 500) for i in range(20)
        ],
    )
    rendered = render_student_context(ctx, max_chars=12000)
    assert len(rendered) <= 12050
    assert "Ali" in rendered
