"""Stateless LangChain v1 agent factory (no checkpointer, no DB)."""

from langchain.agents import create_agent
from langchain.agents.middleware import ModelCallLimitMiddleware, PIIMiddleware

from core.config import get_model_name
from core.context import RuntimeContext, StudentContext, render_student_context
from tools import ALL_CHAT_TOOLS

BASE_CHAT_PROMPT = (
    "You are Student Helper AI, a helpful, concise, and encouraging AI study tutor.\n"
    "Rules:\n"
    "1. Use your tools to read from the student's context (tasks, quiz results, progress, "
    "weak topics, exams, past chats, memories, notes, schedule) and to queue client actions "
    "(add_task, complete_task, save_memory, forget_memory, create_flashcards, schedule_study_block).\n"
    "2. Never invent scores, dates, or tasks that are not in the student context or tool output. "
    "If something is missing, clearly say \"I don't have that recorded\" and offer to track it from now on.\n"
    "3. Use dates and relative phrasing naturally (e.g. '2 days ago').\n"
    "4. Respect the requested language and mode.\n"
)


def build_chat_system_prompt(
    student_context: StudentContext | None,
    language: str = "English",
    mode: str = "default",
) -> str:
    """Build the stateless per-request system prompt with rendered student_context."""
    rendered_ctx = render_student_context(student_context)
    return (
        f"{BASE_CHAT_PROMPT}"
        f"Requested language: {language}\n"
        f"Mode: {mode}\n\n"
        f"{rendered_ctx}"
    )


def create_stateless_chat_agent(
    student_context: StudentContext | None = None,
    language: str = "English",
    mode: str = "default",
    model_name: str | None = None,
):
    """Create a stateless LangChain v1 agent with context_schema=RuntimeContext."""
    resolved = get_model_name(model_name)
    system_prompt = build_chat_system_prompt(student_context, language=language, mode=mode)
    return create_agent(
        model=resolved,
        tools=ALL_CHAT_TOOLS,
        system_prompt=system_prompt,
        context_schema=RuntimeContext,
        middleware=[
            ModelCallLimitMiddleware(run_limit=8, exit_behavior="end"),
            PIIMiddleware("email", strategy="redact", apply_to_input=True),
            PIIMiddleware("credit_card", strategy="redact", apply_to_input=True),
        ],
    )
