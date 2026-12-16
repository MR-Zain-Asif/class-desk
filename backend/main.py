"""FastAPI backend for Student Helper AI."""

import json
import os
import re
from collections.abc import AsyncIterator

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.messages import AIMessageChunk, ToolMessage
from sse_starlette.sse import EventSourceResponse

from agents import (
    get_chat_agent,
    get_planner_agent,
    get_quiz_agent,
    get_summarizer_agent,
)
from data import (
    GLOSSARY,
    SCHEDULE,
    TASKS_STORE,
    add_course_record,
    add_glossary_record,
    append_chat_turn,
    create_task_record,
    get_chat_history,
    save_storage,
)
from schemas import (
    ChatRequest,
    GlossaryItem,
    GlossaryResponse,
    PlanRequest,
    Quiz,
    QuizRequest,
    ScheduleItem,
    ScheduleResponse,
    StudyPlan,
    SummarizeRequest,
    SummarizeResponse,
    Task,
    TaskCreate,
    TaskListResponse,
    TaskUpdate,
)

load_dotenv()

app = FastAPI(title="Student Helper AI API", version="0.1.0")

_raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000")
_allowed_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]
_origin_regex = os.getenv("CORS_ORIGIN_REGEX", r"https://.*\.vercel\.app")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _sanitize_error(exc: Exception) -> str:
    """Return a safe error string with any secret-like tokens redacted."""
    msg = str(exc) or exc.__class__.__name__
    return re.sub(r"(sk-|AIza|key-)[A-Za-z0-9_\-]+", "[REDACTED]", msg)


def _extract_text(content: object) -> str:
    """Extract plain text from string or structured content blocks."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and block.get("type") == "text":
                parts.append(str(block.get("text", "")))
        return "".join(parts)
    return ""


@app.get("/health")
async def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


@app.get("/api/schedule", response_model=ScheduleResponse)
async def get_schedule() -> ScheduleResponse:
    """Return the official course schedule."""
    courses = [ScheduleItem(name=name, timing=timing) for name, timing in SCHEDULE.items()]
    return ScheduleResponse(courses=courses)


@app.post("/api/schedule", response_model=ScheduleItem, status_code=201)
async def add_schedule_course(body: ScheduleItem) -> ScheduleItem:
    """Add or update a course in the official schedule."""
    name, timing = add_course_record(body.name, body.timing)
    return ScheduleItem(name=name, timing=timing)


@app.get("/api/glossary", response_model=GlossaryResponse)
async def get_glossary() -> GlossaryResponse:
    """Return all AI/programming glossary terms."""
    terms = [GlossaryItem(term=term, meaning=meaning) for term, meaning in GLOSSARY.items()]
    return GlossaryResponse(terms=terms)


@app.post("/api/glossary", response_model=GlossaryItem, status_code=201)
async def add_glossary_entry(body: GlossaryItem) -> GlossaryItem:
    """Add or update a term in the official glossary."""
    term, meaning = add_glossary_record(body.term, body.meaning)
    return GlossaryItem(term=term, meaning=meaning)


@app.post("/api/plan", response_model=StudyPlan)
async def create_study_plan(body: PlanRequest) -> StudyPlan:
    """Generate a structured StudyPlan using the planner agent."""
    try:
        planner = get_planner_agent()
        result = await planner.ainvoke(
            {"messages": [{"role": "user", "content": body.request}]}
        )
        structured = result.get("structured_response")
        if structured is None:
            raise HTTPException(status_code=502, detail="Planner did not return a structured plan.")
        if isinstance(structured, StudyPlan):
            return structured
        return StudyPlan.model_validate(structured)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=_sanitize_error(exc)) from exc


@app.post("/api/quiz", response_model=Quiz)
async def create_quiz(body: QuizRequest) -> Quiz:
    """Generate a structured multiple-choice Quiz for a topic."""
    try:
        quiz_agent = get_quiz_agent()
        prompt = f"Generate a {body.count}-question multiple-choice quiz on '{body.topic}'."
        result = await quiz_agent.ainvoke(
            {"messages": [{"role": "user", "content": prompt}]}
        )
        structured = result.get("structured_response")
        if structured is None:
            raise HTTPException(status_code=502, detail="Quiz agent did not return a structured quiz.")
        if isinstance(structured, Quiz):
            return structured
        return Quiz.model_validate(structured)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=_sanitize_error(exc)) from exc


@app.post("/api/summarize", response_model=SummarizeResponse)
async def summarize_notes(body: SummarizeRequest) -> SummarizeResponse:
    """Summarize student notes into concise bullet points."""
    try:
        summarizer = get_summarizer_agent()
        result = await summarizer.ainvoke(
            {"messages": [{"role": "user", "content": body.notes}]}
        )
        structured = result.get("structured_response")
        if structured is None:
            raise HTTPException(status_code=502, detail="Summarizer did not return a structured summary.")
        if isinstance(structured, SummarizeResponse):
            return structured
        return SummarizeResponse.model_validate(structured)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=_sanitize_error(exc)) from exc


@app.get("/api/tasks", response_model=TaskListResponse)
async def get_tasks() -> TaskListResponse:
    """Return all tracked tasks."""
    return TaskListResponse(tasks=list(TASKS_STORE.values()))


@app.post("/api/tasks", response_model=Task, status_code=201)
async def create_task(body: TaskCreate) -> Task:
    """Create a new task."""
    return create_task_record(title=body.title, due=body.due)


@app.patch("/api/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, body: TaskUpdate) -> Task:
    """Update an existing task's title, due date, or done status."""
    task = TASKS_STORE.get(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail=f"Task '{task_id}' not found.")
    if body.title is not None:
        task.title = body.title.strip()
    if body.due is not None:
        task.due = body.due.strip() or None
    if body.done is not None:
        task.done = body.done
    save_storage()
    return task


@app.post("/api/chat/stream")
async def stream_chat(body: ChatRequest) -> EventSourceResponse:
    """Stream chat tokens and tool call events over Server-Sent Events (SSE)."""

    async def event_generator() -> AsyncIterator[dict[str, str]]:
        seen_tool_calls: set[str] = set()
        assistant_chunks: list[str] = []
        try:
            agent = get_chat_agent()
            config = {"configurable": {"thread_id": body.thread_id}}

            # Restore persisted local history if this thread isn't in memory yet
            prior_messages = get_chat_history(body.thread_id)
            state_snapshot = await agent.aget_state(config)
            has_memory = bool(state_snapshot and state_snapshot.values.get("messages"))
            input_messages = (
                [{"role": "user", "content": body.message}]
                if has_memory
                else [*prior_messages, {"role": "user", "content": body.message}]
            )

            append_chat_turn(body.thread_id, "user", body.message)

            async for chunk, _metadata in agent.astream(
                {"messages": input_messages},
                config=config,
                stream_mode="messages",
            ):
                if isinstance(chunk, ToolMessage):
                    continue

                if isinstance(chunk, AIMessageChunk) or hasattr(chunk, "tool_calls"):
                    tool_calls = getattr(chunk, "tool_calls", None) or []
                    for tc in tool_calls:
                        name = tc.get("name")
                        tc_id = tc.get("id") or name
                        if name and tc_id and tc_id not in seen_tool_calls:
                            seen_tool_calls.add(tc_id)
                            yield {
                                "event": "tool_call",
                                "data": json.dumps(
                                    {"name": name, "args": tc.get("args", {})}
                                ),
                            }

                    tool_call_chunks = getattr(chunk, "tool_call_chunks", None) or []
                    for tcc in tool_call_chunks:
                        name = tcc.get("name")
                        tc_id = tcc.get("id") or name
                        if name and tc_id and tc_id not in seen_tool_calls:
                            seen_tool_calls.add(tc_id)
                            yield {
                                "event": "tool_call",
                                "data": json.dumps({"name": name, "args": {}}),
                            }

                    text = _extract_text(getattr(chunk, "content", ""))
                    if text:
                        assistant_chunks.append(text)
                        yield {
                            "event": "token",
                            "data": json.dumps({"text": text}),
                        }

            if assistant_chunks:
                append_chat_turn(body.thread_id, "assistant", "".join(assistant_chunks))

            yield {"event": "done", "data": "{}"}
        except Exception as exc:
            yield {
                "event": "error",
                "data": json.dumps({"message": _sanitize_error(exc)}),
            }

    return EventSourceResponse(event_generator())
