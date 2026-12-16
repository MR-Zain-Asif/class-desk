"""Chat streaming, chat summarization, and memory extraction routers."""

from collections.abc import AsyncIterator

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from langchain_core.messages import AIMessageChunk, ToolMessage
from sse_starlette.sse import EventSourceResponse

from agents import create_stateless_chat_agent
from core.context import RuntimeContext, StudentContext
from core.sse import sanitize_error, sse_event
from core.structured import StructuredGenerationError, generate_structured
from schemas import (
    ChatRequest,
    ChatSummaryOutput,
    MemoryExtractRequest,
    MemoryExtractResponse,
    SummarizeChatRequest,
)
from services.notes_ai import extract_memories

router = APIRouter(prefix="/api", tags=["chat"])


def _extract_text(content: object) -> str:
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


@router.post("/chat/stream")
async def stream_chat(body: ChatRequest) -> EventSourceResponse:
    """Stateless SSE chat stream with student_context, tools, and client_actions."""

    async def event_generator() -> AsyncIterator[dict[str, str]]:
        seen_tool_calls: set[str] = set()
        emitted_actions = 0
        runtime_ctx = RuntimeContext(
            student_context=body.student_context or StudentContext()
        )
        try:
            agent = create_stateless_chat_agent(
                student_context=runtime_ctx.student_context,
                language=body.language,
                mode=body.mode,
            )
            messages = [
                *[{"role": h.role, "content": h.content} for h in body.history],
                {"role": "user", "content": body.message},
            ]
            async for chunk, _metadata in agent.astream(
                {"messages": messages},
                context=runtime_ctx,
                stream_mode="messages",
            ):
                # Emit any newly queued client actions
                while emitted_actions < len(runtime_ctx.client_actions):
                    yield sse_event(
                        "client_action", runtime_ctx.client_actions[emitted_actions]
                    )
                    emitted_actions += 1

                if isinstance(chunk, ToolMessage):
                    continue

                if isinstance(chunk, AIMessageChunk) or hasattr(chunk, "tool_calls"):
                    for tc in getattr(chunk, "tool_calls", None) or []:
                        name = tc.get("name")
                        tc_id = tc.get("id") or name
                        if name and tc_id and tc_id not in seen_tool_calls:
                            seen_tool_calls.add(tc_id)
                            yield sse_event(
                                "tool_call",
                                {"name": name, "args": tc.get("args", {})},
                            )

                    for tcc in getattr(chunk, "tool_call_chunks", None) or []:
                        name = tcc.get("name")
                        tc_id = tcc.get("id") or name
                        if name and tc_id and tc_id not in seen_tool_calls:
                            seen_tool_calls.add(tc_id)
                            yield sse_event("tool_call", {"name": name, "args": {}})

                    text = _extract_text(getattr(chunk, "content", ""))
                    if text:
                        yield sse_event("token", {"text": text})

            while emitted_actions < len(runtime_ctx.client_actions):
                yield sse_event(
                    "client_action", runtime_ctx.client_actions[emitted_actions]
                )
                emitted_actions += 1

            yield sse_event("done", {})
        except Exception as exc:
            yield sse_event("error", {"message": sanitize_error(exc)})

    return EventSourceResponse(event_generator())


@router.post("/summarize-chat", response_model=ChatSummaryOutput)
async def summarize_chat(body: SummarizeChatRequest):
    """Summarize a chat transcript so the client can store it for cross-chat memory."""
    transcript = "\n".join(f"{m.role}: {m.content}" for m in body.messages)
    prompt = (
        f"Summarize this student chat in {body.language} into title, summary, "
        f"topics, key_facts, and open_questions.\n\n{transcript[:16000]}"
    )
    try:
        return await generate_structured(
            ChatSummaryOutput,
            prompt,
            error_code="chat_summary_failed",
        )
    except StructuredGenerationError as exc:
        return JSONResponse(
            status_code=502, content={"error": exc.code, "retryable": True}
        )


@router.post("/memory/extract", response_model=MemoryExtractResponse)
async def memory_extract(body: MemoryExtractRequest):
    """Extract PII-filtered, deduplicated candidate facts for client storage."""
    transcript = "\n".join(f"{m.role}: {m.content}" for m in body.messages)
    try:
        return await extract_memories(
            transcript, body.student_context, language=body.language
        )
    except StructuredGenerationError as exc:
        return JSONResponse(
            status_code=502, content={"error": exc.code, "retryable": True}
        )
