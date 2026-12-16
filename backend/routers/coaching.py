"""Coaching endpoints: homework step-by-step, essay feedback, weekly report, vision OCR."""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from core.structured import StructuredGenerationError
from schemas import (
    EssayFeedbackRequest,
    EssayFeedbackResponse,
    HomeworkStepRequest,
    HomeworkStepResponse,
    VisionOcrRequest,
    VisionOcrResponse,
    WeeklyReportRequest,
    WeeklyReportResponse,
)
from services.notes_ai import essay_feedback, homework_step, vision_ocr, weekly_report

router = APIRouter(prefix="/api", tags=["coaching"])


def _err_502(exc: StructuredGenerationError) -> JSONResponse:
    return JSONResponse(status_code=502, content={"error": exc.code, "retryable": True})


@router.post("/homework/step", response_model=HomeworkStepResponse)
async def post_homework_step(body: HomeworkStepRequest):
    try:
        return await homework_step(
            body.problem,
            body.attempt,
            body.reveal_full_solution,
            body.language,
        )
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/essay/feedback", response_model=EssayFeedbackResponse)
async def post_essay_feedback(body: EssayFeedbackRequest):
    try:
        return await essay_feedback(body.essay, body.rubric, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/report/weekly", response_model=WeeklyReportResponse)
async def post_weekly_report(body: WeeklyReportRequest):
    try:
        return await weekly_report(body.student_context, body.language)
    except StructuredGenerationError as exc:
        return _err_502(exc)


@router.post("/vision/ocr", response_model=VisionOcrResponse)
async def post_vision_ocr(body: VisionOcrRequest):
    try:
        return await vision_ocr(body.image_base64, body.mime_type, body.language)
    except Exception:
        return JSONResponse(
            status_code=502,
            content={"error": "vision_ocr_failed", "retryable": True},
        )
