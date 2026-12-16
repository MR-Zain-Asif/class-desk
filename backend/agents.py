"""LangChain v1 agents for Student Helper AI."""

import os
from functools import lru_cache

from dotenv import load_dotenv
from langchain.agents import create_agent
from langchain.agents.middleware import (
    ModelCallLimitMiddleware,
    PIIMiddleware,
    SummarizationMiddleware,
)
from langgraph.checkpoint.memory import InMemorySaver

from schemas import Quiz, StudyPlan, SummarizeResponse
from tools import (
    add_course,
    add_glossary_term,
    add_task,
    complete_task,
    course_schedule,
    define_term,
    list_tasks,
    quiz_question,
    study_hours,
)

load_dotenv()

DEFAULT_MODEL = "openai:gpt-5.5"

CHAT_SYSTEM_PROMPT = (
    "You are Student Helper AI, a friendly, beginner-friendly AI tutor. "
    "Always use your tools to answer questions about class timings (`course_schedule`), "
    "AI/programming terms (`define_term`), study hour calculations (`study_hours`), "
    "practice quiz questions (`quiz_question`), and student tasks (`add_task`, `list_tasks`, `complete_task`). "
    "You can also update the course schedule (`add_course`) and glossary (`add_glossary_term`). "
    "IMPORTANT: If the student asks to add a new course without specifying the day and time, "
    "ask them for the day and time first before calling `add_course`. Once they provide the day "
    "and time, call `add_course` (which also automatically creates a preparation task in their task list). "
    "If the student wants to add a term to the glossary, call `add_glossary_term` with a clear definition. "
    "Never guess or invent class timings or glossary definitions—if a term is not in the "
    "glossary, say so clearly and offer to add it. Keep explanations clear, encouraging, and concise."
)

PLANNER_SYSTEM_PROMPT = (
    "You are a study planner assistant. Given a student's request, produce a realistic, "
    "structured StudyPlan with clear topic names, hours_per_topic, accurate total_hours "
    "(len(topics) * hours_per_topic), and one practical study tip."
)

QUIZ_SYSTEM_PROMPT = (
    "You are a quiz master for beginner AI & programming students. "
    "Generate accurate multiple-choice questions with exactly 4 options each, "
    "a valid answer_index (0-3), and a clear, concise explanation for the correct answer."
)

SUMMARIZER_SYSTEM_PROMPT = (
    "You are a study notes summarizer. Turn the student's raw notes into 3 to 7 concise, "
    "high-value bullet points in plain language."
)

_checkpointer = InMemorySaver()


def get_model_name(override: str | None = None) -> str:
    """Return the configured provider:model string from env or override."""
    raw = override.strip() if override and override.strip() else os.getenv("MODEL", DEFAULT_MODEL).strip()
    if ":" in raw:
        return raw

    provider = os.getenv("MODEL_PROVIDER", "").strip()
    if provider:
        return f"{provider}:{raw}"

    if "/" in raw:
        if os.getenv("GROQ_API_KEY"):
            return f"groq:{raw}"
        if os.getenv("OPENROUTER_API_KEY"):
            return f"openrouter:{raw}"
        return raw.replace("/", ":", 1)

    return raw


@lru_cache(maxsize=4)
def get_chat_agent(model_name: str | None = None):
    """Create or return a cached chat agent with tools, middleware, and checkpointer."""
    resolved_model = get_model_name(model_name)
    return create_agent(
        model=resolved_model,
        tools=[
            course_schedule,
            define_term,
            study_hours,
            quiz_question,
            add_course,
            add_glossary_term,
            add_task,
            list_tasks,
            complete_task,
        ],
        system_prompt=CHAT_SYSTEM_PROMPT,
        middleware=[
            ModelCallLimitMiddleware(run_limit=10, exit_behavior="end"),
            PIIMiddleware("email", strategy="redact", apply_to_input=True),
            PIIMiddleware("credit_card", strategy="redact", apply_to_input=True),
            SummarizationMiddleware(
                model=resolved_model,
                trigger=("messages", 30),
                keep=("messages", 10),
            ),
        ],
        checkpointer=_checkpointer,
    )


@lru_cache(maxsize=4)
def get_planner_agent(model_name: str | None = None):
    """Create or return a cached planner agent with structured StudyPlan output."""
    resolved_model = get_model_name(model_name)
    return create_agent(
        model=resolved_model,
        tools=[],
        system_prompt=PLANNER_SYSTEM_PROMPT,
        response_format=StudyPlan,
    )


@lru_cache(maxsize=4)
def get_quiz_agent(model_name: str | None = None):
    """Create or return a cached quiz agent with structured Quiz output."""
    resolved_model = get_model_name(model_name)
    return create_agent(
        model=resolved_model,
        tools=[],
        system_prompt=QUIZ_SYSTEM_PROMPT,
        response_format=Quiz,
    )


@lru_cache(maxsize=4)
def get_summarizer_agent(model_name: str | None = None):
    """Create or return a cached summarizer agent with structured bullet output."""
    resolved_model = get_model_name(model_name)
    return create_agent(
        model=resolved_model,
        tools=[],
        system_prompt=SUMMARIZER_SYSTEM_PROMPT,
        response_format=SummarizeResponse,
    )
