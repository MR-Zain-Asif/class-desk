"""Reliable structured output generation with 3-tier fallback, retries, and batching."""

import asyncio
import json
import re
from typing import Any, TypeVar

from langchain.chat_models import init_chat_model
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel, Field

from core.config import get_structured_model_name

T = TypeVar("T", bound=BaseModel)


class StructuredGenerationError(Exception):
    """Raised when all structured output strategies and retries fail."""

    def __init__(self, code: str = "structured_generation_failed") -> None:
        super().__init__(code)
        self.code = code


class QuizQuestionFlat(BaseModel):
    """Flat quiz question schema for reliable structured decoding."""

    question: str = Field(description="Clear question text.")
    options: list[str] = Field(description="Exactly 4 distinct answer choices.")
    answer_index: int = Field(description="0-based index (0 to 3) of correct option.")
    explanation: str = Field(description="Short explanation of the correct answer.")
    topic_tag: str = Field(default="general", description="Short topic label.")


class QuizBatchFlat(BaseModel):
    """Batch of quiz questions."""

    topic: str = Field(description="Quiz topic.")
    questions: list[QuizQuestionFlat] = Field(description="List of questions.")


def _strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def _extract_first_json_block(text: str) -> str:
    cleaned = _strip_code_fences(text)
    start_obj = cleaned.find("{")
    start_arr = cleaned.find("[")
    starts = [i for i in (start_obj, start_arr) if i != -1]
    if not starts:
        return cleaned
    start = min(starts)
    open_ch = cleaned[start]
    close_ch = "}" if open_ch == "{" else "]"
    depth = 0
    in_str = False
    escape = False
    for idx in range(start, len(cleaned)):
        ch = cleaned[idx]
        if escape:
            escape = False
            continue
        if ch == "\\" and in_str:
            escape = True
            continue
        if ch == '"':
            in_str = not in_str
            continue
        if in_str:
            continue
        if ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return cleaned[start : idx + 1]
    return cleaned[start:]


def _repair_trailing_commas(text: str) -> str:
    return re.sub(r",\s*([}\]])", r"\1", text)


def parse_json_to_model(raw_text: str, schema: type[T]) -> T:
    """Extract JSON from raw text, repair trailing commas, and validate with Pydantic."""
    if not raw_text or not raw_text.strip():
        raise ValueError("Empty model output")
    extracted = _extract_first_json_block(raw_text)
    repaired = _repair_trailing_commas(extracted)
    parsed = json.loads(repaired)
    return schema.model_validate(parsed)


def _build_llm(
    model_name: str | None, temperature: float, max_tokens: int
) -> BaseChatModel:
    resolved = get_structured_model_name(model_name)
    return init_chat_model(
        resolved,
        temperature=temperature,
        max_tokens=max_tokens,
        streaming=False,
    )


async def generate_structured(
    schema: type[T],
    prompt: str,
    *,
    system_prompt: str = "You are a precise academic assistant.",
    model_name: str | None = None,
    temperature: float = 0.3,
    max_tokens: int = 3072,
    error_code: str = "structured_generation_failed",
    llm: BaseChatModel | None = None,
) -> T:
    """Generate a Pydantic-validated object using json_schema -> function_calling -> JSON repair."""
    model = llm or _build_llm(model_name, temperature, max_tokens)
    strategies = ("json_schema", "function_calling", "plain_json")
    last_error = ""

    for attempt, strategy in enumerate(strategies):
        retry_note = (
            f"\n\nPrevious attempt failed validation ({last_error[:300]}). Fix this strictly."
            if attempt > 0 and last_error
            else ""
        )
        try:
            if strategy in ("json_schema", "function_calling"):
                structured_llm = model.with_structured_output(schema, method=strategy)
                msgs = [
                    SystemMessage(content=system_prompt),
                    HumanMessage(content=prompt + retry_note),
                ]
                res = await structured_llm.ainvoke(msgs)
                if res is None:
                    raise ValueError("Model returned None")
                if isinstance(res, schema):
                    return res
                return schema.model_validate(res)

            # Strategy (c): plain-text JSON + local extraction & repair
            schema_json = json.dumps(schema.model_json_schema(), ensure_ascii=False)
            json_prompt = (
                f"{prompt}{retry_note}\n\n"
                f"Return ONLY valid JSON matching this JSON schema (no markdown, no extra text):\n{schema_json}"
            )
            raw_msg = await model.ainvoke(
                [SystemMessage(content=system_prompt), HumanMessage(content=json_prompt)]
            )
            content = raw_msg.content if hasattr(raw_msg, "content") else str(raw_msg)
            if isinstance(content, list):
                content = "".join(
                    str(b.get("text", "")) if isinstance(b, dict) else str(b)
                    for b in content
                )
            return parse_json_to_model(str(content), schema)
        except Exception as exc:
            last_error = str(exc) or exc.__class__.__name__

    raise StructuredGenerationError(error_code)


def _is_valid_quiz_question(q: QuizQuestionFlat) -> bool:
    if not q.question.strip() or not q.explanation.strip():
        return False
    if len(q.options) != 4:
        return False
    clean_opts = [o.strip() for o in q.options if o.strip()]
    if len(clean_opts) != 4 or len(set(o.lower() for o in clean_opts)) != 4:
        return False
    if not (0 <= q.answer_index <= 3):
        return False
    return True


async def generate_quiz_batched(
    topic_or_source: str,
    count: int,
    difficulty: str = "Beginner",
    language: str = "English",
    model_name: str | None = None,
    llm: BaseChatModel | None = None,
) -> QuizBatchFlat:
    """Generate quizzes in batches of <=5 (max 3 concurrent) with deduplication & top-up."""
    sem = asyncio.Semaphore(3)
    batch_sizes: list[int] = []
    remaining = count
    while remaining > 0:
        sz = min(5, remaining)
        batch_sizes.append(sz)
        remaining -= sz

    async def _run_batch(sz: int, avoid: list[str]) -> list[QuizQuestionFlat]:
        avoid_text = (
            "\nDo NOT repeat these questions:\n- " + "\n- ".join(avoid[:15])
            if avoid
            else ""
        )
        prompt = (
            f"Generate {sz} {difficulty}-level multiple-choice questions on: {topic_or_source}.\n"
            f"Language: {language}.\n"
            f"Each question must have exactly 4 distinct options, answer_index (0-3), "
            f"a non-empty explanation, and a short topic_tag.{avoid_text}"
        )
        async with sem:
            batch = await generate_structured(
                QuizBatchFlat,
                prompt,
                system_prompt="You are a careful academic quiz author.",
                model_name=model_name,
                temperature=0.3,
                max_tokens=2500,
                error_code="quiz_generation_failed",
                llm=llm,
            )
        return [q for q in batch.questions if _is_valid_quiz_question(q)]

    # Run initial batches in parallel
    results = await asyncio.gather(*[_run_batch(sz, []) for sz in batch_sizes])

    seen_q: set[str] = set()
    collected: list[QuizQuestionFlat] = []
    for batch_qs in results:
        for q in batch_qs:
            key = q.question.strip().lower()
            if key not in seen_q:
                seen_q.add(key)
                collected.append(q)

    # Top-up once if any questions were dropped or duplicated
    if len(collected) < count:
        needed = min(5, count - len(collected))
        try:
            extra = await _run_batch(needed, [q.question for q in collected])
            for q in extra:
                key = q.question.strip().lower()
                if key not in seen_q:
                    seen_q.add(key)
                    collected.append(q)
        except StructuredGenerationError:
            if not collected:
                raise

    if not collected:
        raise StructuredGenerationError("quiz_generation_failed")

    return QuizBatchFlat(
        topic=topic_or_source[:80],
        questions=collected[:count],
    )
