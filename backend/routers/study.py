"""Study quiz, study plan, daily plan, schedule, and glossary routers."""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from core.context import render_student_context
from core.structured import (
    StructuredGenerationError,
    generate_quiz_batched,
    generate_structured,
)
from schemas import (
    DailyPlan,
    DailyPlanRequest,
    GlossaryItem,
    GlossaryResponse,
    PlanRequest,
    Quiz,
    QuizQuestion,
    QuizRequest,
    ScheduleItem,
    ScheduleResponse,
    StudyPlan,
)
from tools import DEFAULT_GLOSSARY, DEFAULT_SCHEDULE

router = APIRouter(prefix="/api", tags=["study"])


@router.get("/schedule", response_model=ScheduleResponse)
async def get_schedule() -> ScheduleResponse:
    """Return the default course schedule catalog."""
    return ScheduleResponse(
        courses=[ScheduleItem(name=k, timing=v) for k, v in DEFAULT_SCHEDULE.items()]
    )


@router.get("/glossary", response_model=GlossaryResponse)
async def get_glossary() -> GlossaryResponse:
    """Return the default AI glossary terms."""
    return GlossaryResponse(
        terms=[GlossaryItem(term=k, meaning=v) for k, v in DEFAULT_GLOSSARY.items()]
    )


@router.post("/quiz", response_model=Quiz)
async def create_quiz(body: QuizRequest):
    """Generate a validated, batched MCQ quiz with reliable fallback strategies."""
    source = body.topic.strip()
    if body.use_weak_topics and body.student_context and body.student_context.quizzes:
        weak = body.student_context.quizzes.weak_topics
        if weak:
            source = f"Weak topics: {', '.join(weak)}"
    if body.note_text.strip():
        source = f"Notes excerpt:\n{body.note_text[:12000]}"
    if not source:
        source = "LangChain and AI Fundamentals"

    try:
        batch = await generate_quiz_batched(
            topic_or_source=source,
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
        return JSONResponse(
            status_code=502, content={"error": exc.code, "retryable": True}
        )


@router.post("/plan", response_model=StudyPlan)
async def create_study_plan(body: PlanRequest):
    """Generate a structured StudyPlan using student_context if provided."""
    ctx_block = render_student_context(body.student_context) if body.student_context else ""
    prompt = (
        f"Create a realistic StudyPlan in {body.language} for: {body.request}\n"
        f"Ensure total_hours = len(topics) * hours_per_topic.\n\n{ctx_block}"
    )
    try:
        return await generate_structured(
            StudyPlan,
            prompt,
            error_code="plan_generation_failed",
        )
    except StructuredGenerationError as exc:
        return JSONResponse(
            status_code=502, content={"error": exc.code, "retryable": True}
        )


@router.post("/plan/daily", response_model=DailyPlan)
async def create_daily_plan(body: DailyPlanRequest):
    """Generate a daily time-blocked plan from weak topics, exams, and open tasks."""
    ctx_block = render_student_context(body.student_context)
    today_date = (
        body.student_context.today.date
        if body.student_context and body.student_context.today and body.student_context.today.date
        else "Today"
    )
    prompt = (
        f"Create a focused daily study plan for {today_date} ({body.available_minutes} minutes total) "
        f"in {body.language}. Focus: {body.focus or 'highest priority tasks, weak topics, and upcoming exams'}.\n\n"
        f"{ctx_block}"
    )
    try:
        return await generate_structured(
            DailyPlan,
            prompt,
            error_code="daily_plan_failed",
        )
    except StructuredGenerationError as exc:
        return JSONResponse(
            status_code=502, content={"error": exc.code, "retryable": True}
        )
