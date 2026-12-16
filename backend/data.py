"""Persistent local JSON storage for schedule, glossary, quiz bank, tasks, and chat history."""

import json
import os
import uuid
from pathlib import Path

from schemas import Task

STORAGE_PATH = (
    Path("/tmp/storage.json")
    if os.getenv("VERCEL")
    else Path(__file__).resolve().parent / "storage.json"
)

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

QUIZ_BANK: dict[str, list[dict[str, object]]] = {
    "LangChain": [
        {
            "question": "Which function creates an agent in LangChain v1?",
            "options": [
                "create_agent",
                "initialize_agent",
                "build_llm_chain",
                "make_react_runner",
            ],
            "answer_index": 0,
            "explanation": "LangChain v1 standardizes agent creation on `from langchain.agents import create_agent`.",
        },
        {
            "question": "What part of a @tool function does the LLM read to understand when to call it?",
            "options": [
                "Only the return type",
                "The function docstring and argument schema",
                "Inline comments inside the body",
                "The module filename",
            ],
            "answer_index": 1,
            "explanation": "The model sees the tool name, parameter schema, and docstring.",
        },
    ],
    "RAG": [
        {
            "question": "What does RAG stand for?",
            "options": [
                "Random Access Graph",
                "Retrieval-Augmented Generation",
                "Recursive Agent Gateway",
                "Ranked Answer Generator",
            ],
            "answer_index": 1,
            "explanation": "RAG retrieves relevant external context and passes it to the LLM before generation.",
        }
    ],
}

SCHEDULE: dict[str, str] = dict(DEFAULT_SCHEDULE)
GLOSSARY: dict[str, str] = dict(DEFAULT_GLOSSARY)
TASKS_STORE: dict[str, Task] = {}
CHAT_HISTORY: dict[str, list[dict[str, str]]] = {}


def save_storage() -> None:
    """Persist schedule, glossary, tasks, and chat history to storage.json."""
    try:
        payload = {
            "schedule": SCHEDULE,
            "glossary": GLOSSARY,
            "tasks": {tid: task.model_dump() for tid, task in TASKS_STORE.items()},
            "chat_history": CHAT_HISTORY,
        }
        STORAGE_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    except Exception:
        pass


def load_storage() -> None:
    """Load persisted data from storage.json if it exists."""
    if not STORAGE_PATH.exists():
        return
    try:
        raw = json.loads(STORAGE_PATH.read_text(encoding="utf-8"))
        if isinstance(raw.get("schedule"), dict):
            SCHEDULE.update({str(k): str(v) for k, v in raw["schedule"].items()})
        if isinstance(raw.get("glossary"), dict):
            GLOSSARY.update({str(k): str(v) for k, v in raw["glossary"].items()})
        if isinstance(raw.get("tasks"), dict):
            for tid, tdata in raw["tasks"].items():
                try:
                    TASKS_STORE[str(tid)] = Task.model_validate(tdata)
                except Exception:
                    pass
        if isinstance(raw.get("chat_history"), dict):
            for tid, msgs in raw["chat_history"].items():
                if isinstance(msgs, list):
                    CHAT_HISTORY[str(tid)] = [
                        {"role": str(m["role"]), "content": str(m["content"])}
                        for m in msgs
                        if isinstance(m, dict) and "role" in m and "content" in m
                    ]
    except Exception:
        pass


load_storage()


def create_task_record(title: str, due: str | None = None) -> Task:
    """Create, store, and persist a new task record."""
    task_id = uuid.uuid4().hex[:8]
    task = Task(
        id=task_id,
        title=title.strip(),
        due=due.strip() if due else None,
        done=False,
    )
    TASKS_STORE[task_id] = task
    save_storage()
    return task


def add_course_record(name: str, timing: str) -> tuple[str, str]:
    """Add or update a course in the schedule and persist."""
    clean_name = name.strip()
    clean_timing = timing.strip()
    SCHEDULE[clean_name] = clean_timing
    save_storage()
    return clean_name, clean_timing


def add_glossary_record(term: str, meaning: str) -> tuple[str, str]:
    """Add or update a glossary term and persist."""
    clean_term = term.strip()
    clean_meaning = meaning.strip()
    GLOSSARY[clean_term] = clean_meaning
    save_storage()
    return clean_term, clean_meaning


def append_chat_turn(thread_id: str, role: str, content: str) -> None:
    """Append a user or assistant message to persistent local chat history."""
    if not content.strip():
        return
    history = CHAT_HISTORY.setdefault(thread_id, [])
    history.append({"role": role, "content": content})
    # Keep last 40 messages per thread to bound prompt size
    if len(history) > 40:
        CHAT_HISTORY[thread_id] = history[-40:]
    save_storage()


def get_chat_history(thread_id: str) -> list[dict[str, str]]:
    """Return persisted chat messages for a thread_id."""
    return list(CHAT_HISTORY.get(thread_id, []))
