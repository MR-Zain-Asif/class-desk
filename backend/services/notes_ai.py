"""Stateless AI services for notes map-reduce, memory extraction, coaching, and OCR."""

import asyncio
import re
from collections.abc import AsyncIterator

from langchain.chat_models import init_chat_model
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import HumanMessage, SystemMessage

from core.config import get_model_name
from core.context import StudentContext, render_student_context
from core.structured import generate_structured
from schemas import (
    ActionItemsResponse,
    CheatSheetResponse,
    EssayFeedbackResponse,
    FlashcardsResponse,
    HomeworkStepResponse,
    KeyTermsResponse,
    MemoryCandidate,
    MemoryExtractResponse,
    MindMapResponse,
    NotesAskRequest,
    NotesAskResponse,
    NotesSummarizeResponse,
    TextResultResponse,
    VisionOcrResponse,
    WeeklyReportResponse,
)

_PII_PATTERN = re.compile(
    r"(sk-[A-Za-z0-9_\-]{8,}|gsk_[A-Za-z0-9_\-]{8,}|AIza[A-Za-z0-9_\-]{8,}|"
    r"\b(?:\d[ -]*?){13,16}\b|password\s*[:=]\s*\S+)",
    re.IGNORECASE,
)


def chunk_text(text: str, chunk_size: int = 12000, overlap: int = 400) -> list[str]:
    """Split long text into overlapping chunks for map-reduce processing."""
    clean = text.strip()
    if len(clean) <= chunk_size:
        return [clean]
    chunks: list[str] = []
    start = 0
    while start < len(clean):
        end = min(len(clean), start + chunk_size)
        chunks.append(clean[start:end])
        if end >= len(clean):
            break
        start = max(0, end - overlap)
    return chunks


async def summarize_notes_map_reduce(
    notes: str,
    mode: str = "bullets",
    language: str = "English",
    llm: BaseChatModel | None = None,
) -> NotesSummarizeResponse:
    """Summarize notes of any length using map-reduce for long inputs."""
    chunks = chunk_text(notes)
    mode_instructions = {
        "short": "Produce 2-3 ultra-concise summary sentences.",
        "detailed": "Produce 6-10 thorough summary points covering all key details.",
        "bullets": "Produce 4-8 crisp bullet points.",
        "eli5": "Explain the concepts simply as if to a complete beginner.",
        "exam_revision": "Produce high-yield exam revision points, formulas, and common pitfalls.",
    }.get(mode, "Produce 4-8 crisp bullet points.")

    if len(chunks) == 1:
        prompt = (
            f"Summarize these notes.\nMode: {mode} ({mode_instructions})\n"
            f"Language: {language}\n\nNotes:\n{chunks[0]}"
        )
        return await generate_structured(
            NotesSummarizeResponse,
            prompt,
            system_prompt="You are a concise academic notes summarizer.",
            error_code="notes_summarization_failed",
            llm=llm,
        )

    sem = asyncio.Semaphore(3)

    async def _map_chunk(idx: int, chunk: str) -> list[str]:
        async with sem:
            res = await generate_structured(
                NotesSummarizeResponse,
                (
                    f"Extract the most important points from section {idx + 1}/{len(chunks)} "
                    f"in {language}.\n\nSection:\n{chunk}"
                ),
                system_prompt="You extract key points from a section of study notes.",
                error_code="notes_summarization_failed",
                llm=llm,
            )
            return res.summary

    mapped = await asyncio.gather(
        *[_map_chunk(i, ch) for i, ch in enumerate(chunks)]
    )
    combined = "\n".join(f"- {pt}" for pts in mapped for pt in pts)
    reduce_prompt = (
        f"Merge and synthesize these section summaries into a cohesive final summary.\n"
        f"Mode: {mode} ({mode_instructions})\n"
        f"Language: {language}\n\nSection Points:\n{combined[:24000]}"
    )
    return await generate_structured(
        NotesSummarizeResponse,
        reduce_prompt,
        system_prompt="You synthesize study note summaries without losing key facts.",
        error_code="notes_summarization_failed",
        llm=llm,
    )


async def stream_notes_summary(
    notes: str, mode: str = "bullets", language: str = "English"
) -> AsyncIterator[str]:
    """Stream a notes summary token-by-token."""
    model = init_chat_model(get_model_name(), temperature=0.3, streaming=True)
    truncated = notes[:24000]
    prompt = (
        f"Summarize these notes in '{mode}' mode using {language}.\n\nNotes:\n{truncated}"
    )
    async for chunk in model.astream(
        [
            SystemMessage(content="You are an academic notes summarizer."),
            HumanMessage(content=prompt),
        ]
    ):
        text = chunk.content if isinstance(chunk.content, str) else ""
        if text:
            yield text


def filter_and_dedupe_memories(
    candidates: list[MemoryCandidate],
    ctx: StudentContext | None,
) -> list[MemoryCandidate]:
    """Strip PII/secrets and deduplicate against existing student_context.memories."""
    existing = {
        m.text.strip().lower() for m in (ctx.memories if ctx else []) if m.text.strip()
    }
    clean: list[MemoryCandidate] = []
    seen: set[str] = set()
    for c in candidates:
        txt = c.text.strip()
        if not txt or _PII_PATTERN.search(txt):
            continue
        key = txt.lower()
        if key in existing or key in seen:
            continue
        seen.add(key)
        clean.append(MemoryCandidate(text=txt, type=c.type or "fact"))
    return clean


async def extract_memories(
    transcript: str,
    ctx: StudentContext | None,
    language: str = "English",
    llm: BaseChatModel | None = None,
) -> MemoryExtractResponse:
    """Extract safe, non-duplicate candidate facts about the student."""
    prompt = (
        f"Extract concise, long-term helpful facts, goals, or preferences about the student "
        f"from this conversation (e.g. exam dates, preferred language, weak topics).\n"
        f"NEVER extract passwords, API keys, credit cards, or secrets.\n"
        f"Language: {language}\n\nConversation:\n{transcript[:16000]}"
    )
    raw = await generate_structured(
        MemoryExtractResponse,
        prompt,
        system_prompt="You extract safe student learning preferences and facts.",
        error_code="memory_extraction_failed",
        llm=llm,
    )
    return MemoryExtractResponse(
        candidates=filter_and_dedupe_memories(raw.candidates, ctx)
    )


async def answer_from_chunks(
    req: NotesAskRequest, llm: BaseChatModel | None = None
) -> NotesAskResponse:
    """Answer strictly from client-selected note chunks with chunk-id citations."""
    chunks_text = "\n\n".join(f"[{c.id}]\n{c.text}" for c in req.chunks)
    prompt = (
        f"Answer the question ONLY using the provided note chunks below. "
        f"Cite the chunk IDs you used in `citations`. "
        f"If the answer is not in the chunks, say \"I don't have that in the selected notes.\"\n"
        f"Language: {req.language}\n\n"
        f"Question: {req.question}\n\nChunks:\n{chunks_text}"
    )
    return await generate_structured(
        NotesAskResponse,
        prompt,
        system_prompt="You answer strictly from provided chunks with exact citations.",
        error_code="notes_ask_failed",
        llm=llm,
    )


async def generate_key_terms(
    notes: str, language: str, llm: BaseChatModel | None = None
) -> KeyTermsResponse:
    return await generate_structured(
        KeyTermsResponse,
        f"Extract 5-10 key terms and definitions in {language} from:\n{notes[:20000]}",
        error_code="key_terms_failed",
        llm=llm,
    )


async def generate_flashcards_from_notes(
    notes: str, language: str, llm: BaseChatModel | None = None
) -> FlashcardsResponse:
    return await generate_structured(
        FlashcardsResponse,
        f"Create 5-10 study flashcards (front/back) in {language} from:\n{notes[:20000]}",
        error_code="flashcards_failed",
        llm=llm,
    )


async def generate_mind_map(
    notes: str, language: str, llm: BaseChatModel | None = None
) -> MindMapResponse:
    return await generate_structured(
        MindMapResponse,
        f"Build a hierarchical mind map (max depth 3) in {language} from:\n{notes[:20000]}",
        error_code="mind_map_failed",
        llm=llm,
    )


async def translate_notes(
    notes: str, target_language: str, llm: BaseChatModel | None = None
) -> TextResultResponse:
    return await generate_structured(
        TextResultResponse,
        f"Translate the following study notes accurately into {target_language}:\n{notes[:20000]}",
        error_code="translate_failed",
        llm=llm,
    )


async def rewrite_notes(
    notes: str, style: str, language: str, llm: BaseChatModel | None = None
) -> TextResultResponse:
    return await generate_structured(
        TextResultResponse,
        f"Rewrite these study notes in a '{style}' style in {language}:\n{notes[:20000]}",
        error_code="rewrite_failed",
        llm=llm,
    )


async def extract_action_items(
    notes: str, language: str, llm: BaseChatModel | None = None
) -> ActionItemsResponse:
    return await generate_structured(
        ActionItemsResponse,
        f"Extract concrete study action items in {language} from:\n{notes[:20000]}",
        error_code="action_items_failed",
        llm=llm,
    )


async def build_cheat_sheet(
    notes: str, language: str, llm: BaseChatModel | None = None
) -> CheatSheetResponse:
    return await generate_structured(
        CheatSheetResponse,
        f"Create a concise exam cheat sheet in {language} from:\n{notes[:20000]}",
        error_code="cheat_sheet_failed",
        llm=llm,
    )


async def homework_step(
    problem: str,
    attempt: str,
    reveal_full_solution: bool,
    language: str,
    llm: BaseChatModel | None = None,
) -> HomeworkStepResponse:
    sol_rule = (
        "Include `full_solution` because the student explicitly requested it."
        if reveal_full_solution
        else "Set `full_solution` to null; give hints and the next step only."
    )
    prompt = (
        f"Help the student step-by-step with this problem in {language}.\n"
        f"{sol_rule}\n\nProblem: {problem}\nStudent attempt: {attempt or 'None yet'}"
    )
    return await generate_structured(
        HomeworkStepResponse,
        prompt,
        error_code="homework_step_failed",
        llm=llm,
    )


async def essay_feedback(
    essay: str, rubric: str, language: str, llm: BaseChatModel | None = None
) -> EssayFeedbackResponse:
    prompt = (
        f"Evaluate this student essay against rubric ({rubric}) in {language}.\n"
        f"Return score_out_of_10, strengths, issues, and an improved_excerpt.\n\nEssay:\n{essay}"
    )
    return await generate_structured(
        EssayFeedbackResponse,
        prompt,
        error_code="essay_feedback_failed",
        llm=llm,
    )


async def weekly_report(
    ctx: StudentContext | None, language: str, llm: BaseChatModel | None = None
) -> WeeklyReportResponse:
    rendered = render_student_context(ctx)
    prompt = (
        f"Generate an encouraging weekly study report in {language} based strictly on "
        f"the student context below.\n\n{rendered}"
    )
    return await generate_structured(
        WeeklyReportResponse,
        prompt,
        error_code="weekly_report_failed",
        llm=llm,
    )


async def vision_ocr(
    image_base64: str, mime_type: str, language: str
) -> VisionOcrResponse:
    """Extract text from photographed notes using a vision-capable model."""
    model = init_chat_model(get_model_name(), temperature=0.1, max_tokens=2048)
    data_url = f"data:{mime_type};base64,{image_base64}"
    msg = HumanMessage(
        content=[
            {
                "type": "text",
                "text": f"Transcribe all handwritten or printed text from this image cleanly ({language}).",
            },
            {"type": "image_url", "image_url": {"url": data_url}},
        ]
    )
    res = await model.ainvoke([msg])
    text = res.content if isinstance(res.content, str) else str(res.content)
    return VisionOcrResponse(extracted_text=text.strip())
