"""Notes AI endpoints (summarize, key-terms, flashcards, quiz, mind-map, translate, rewrite, action-items, cheat-sheet, ask)."""

from collections.abc import AsyncIterator

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from sse_starlette.sse import EventSourceResponse

from core.sse import sanitize_error, sse_event
from core.structured import StructuredGenerationError, generate_quiz_batched
from schemas import (
    ActionItemsResponse,
    CheatSheetResponse,
    FlashcardsResponse,
    KeyTermsResponse,
    MindMapResponse,
    NotesAskRequest,
    NotesAskResponse,
    NotesRequest,
    NotesRewriteRequest,
    NotesSummarizeRequest,
    NotesSummarizeResponse,
    NotesTranslateRequest,
    Quiz,
    QuizQuestion,
    QuizRequest,
    TextResultResponse,
)
from services.notes_ai import (
    answer_from_chunks,
    build_cheat_sheet,
    extract_action_items,
    generate_flashcards_from_notes,
    generate_key_terms,
    generate_mind_map,
    rewrite_notes,
    stream_notes_summary,
    summarize_notes_map_reduce,
    translate_notes,
)

router = APIRouter(prefix="/api/notes", tags=["notes"])


def _err_502(exc: StructuredGenerationError) -> JSONResponse:
    return JSONResponse(status_code=502, content={"error": exc.code, "retryable": True})


@router.post("/summarize")
async def notes_summarize(body: NotesSummarizeRequest):
    """Summarize notes (map-reduce for long text; optional SSE streaming)."""
    if body.stream:
        async def gen() -> AsyncIterator[dict[str, str]]:
            try:
                async for token in stream_notes_summary(
                    body.notes, mode=body.mode, language=body.language
                ):
                    yield sse_event("token", {"text": token})
                yield sse_event("done", {})
            except Exception as exc:
                yield sse_event("error", {"message": sanitize_error(exc)})

        return EventSourceResponse(gen())

    try:
        return await summarize_notes_map_reduce(
            body.notes, mode=body.mode, language=body.language
        )
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/key-terms", response_model=KeyTermsResponse)
async def notes_key_terms(body: NotesRequest):
    try:
        return await generate_key_terms(body.notes, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/flashcards", response_model=FlashcardsResponse)
async def notes_flashcards(body: NotesRequest):
    try:
        return await generate_flashcards_from_notes(body.notes, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/quiz", response_model=Quiz)
async def notes_quiz(body: QuizRequest):
    source = body.note_text.strip() or body.topic.strip() or "Provided notes"
    try:
        batch = await generate_quiz_batched(
            topic_or_source=source[:16000],
            count=body.count,
            difficulty=body.difficulty,
            language=body.language,
        )
        return Quiz(
            topic=batch.topic,
            questions=[
                QuizQuestion(
                    question=q.question,
                    options=q.options,
                    answer_index=q.answer_index,
                    explanation=q.explanation,
                    topic_tag=q.topic_tag,
                )
                for q in batch.questions
            ],
        )
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/mind-map", response_model=MindMapResponse)
async def notes_mind_map(body: NotesRequest):
    try:
        return await generate_mind_map(body.notes, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/translate", response_model=TextResultResponse)
async def notes_translate(body: NotesTranslateRequest):
    try:
        return await translate_notes(body.notes, body.target_language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/rewrite", response_model=TextResultResponse)
async def notes_rewrite(body: NotesRewriteRequest):
    try:
        return await rewrite_notes(body.notes, body.style, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/action-items", response_model=ActionItemsResponse)
async def notes_action_items(body: NotesRequest):
    try:
        return await extract_action_items(body.notes, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/cheat-sheet", response_model=CheatSheetResponse)
async def notes_cheat_sheet(body: NotesRequest):
    try:
        return await build_cheat_sheet(body.notes, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/ask", response_model=NotesAskResponse)
async def notes_ask(body: NotesAskRequest):
    try:
        return await answer_from_chunks(body)
    except StructuredGenerationError as exc:
        return _err_502(exc)
