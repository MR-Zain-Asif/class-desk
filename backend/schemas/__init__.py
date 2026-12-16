"""Pydantic schemas for all stateless Student Helper AI endpoints."""

from typing import Literal

from pydantic import BaseModel, Field

from core.context import StudentContext


class BaseAIRequest(BaseModel):
    """Common fields accepted by every AI endpoint."""

    mode: str = Field(default="default", max_length=64)
    language: str = Field(default="English", max_length=32)
    student_context: StudentContext | None = None


class ChatHistoryItem(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(max_length=8000)


class ChatRequest(BaseAIRequest):
    thread_id: str = Field(min_length=1, max_length=128)
    message: str = Field(min_length=1, max_length=6000)
    history: list[ChatHistoryItem] = Field(default_factory=list, max_length=40)


class SummarizeChatRequest(BaseAIRequest):
    messages: list[ChatHistoryItem] = Field(min_length=1, max_length=60)


class ChatSummaryOutput(BaseModel):
    title: str = Field(description="Short title for this chat.")
    summary: str = Field(description="Concise 2-3 sentence summary.")
    topics: list[str] = Field(description="Key topics discussed.")
    key_facts: list[str] = Field(description="Important facts or decisions.")
    open_questions: list[str] = Field(description="Unresolved follow-up questions.")


class MemoryExtractRequest(BaseAIRequest):
    messages: list[ChatHistoryItem] = Field(min_length=1, max_length=60)


class MemoryCandidate(BaseModel):
    text: str = Field(description="Concise fact worth remembering about the student.")
    type: str = Field(default="preference", description="preference, goal, or fact.")


class MemoryExtractResponse(BaseModel):
    candidates: list[MemoryCandidate] = Field(default_factory=list)


class StudyPlan(BaseModel):
    topics: list[str]
    hours_per_topic: float
    total_hours: float
    tip: str


class PlanRequest(BaseAIRequest):
    request: str = Field(min_length=1, max_length=3000)


class DailyBlock(BaseModel):
    time_slot: str
    task: str
    minutes: int
    reason: str


class DailyPlanRequest(BaseAIRequest):
    available_minutes: int = Field(default=120, ge=15, le=720)
    focus: str = Field(default="", max_length=500)


class DailyPlan(BaseModel):
    date: str
    blocks: list[DailyBlock]
    priority_note: str


class QuizQuestion(BaseModel):
    question: str
    options: list[str] = Field(min_length=4, max_length=4)
    answer_index: int = Field(ge=0, le=3)
    explanation: str
    topic_tag: str = "general"


class Quiz(BaseModel):
    topic: str
    questions: list[QuizQuestion]


class QuizRequest(BaseAIRequest):
    topic: str = Field(default="", max_length=500)
    note_text: str = Field(default="", max_length=30000)
    use_weak_topics: bool = False
    difficulty: str = Field(default="Beginner", max_length=32)
    count: int = Field(default=5, ge=1, le=20)


class ScheduleItem(BaseModel):
    name: str
    timing: str


class ScheduleResponse(BaseModel):
    courses: list[ScheduleItem]


class GlossaryItem(BaseModel):
    term: str
    meaning: str


class GlossaryResponse(BaseModel):
    terms: list[GlossaryItem]


class NotesRequest(BaseAIRequest):
    notes: str = Field(min_length=1, max_length=250000)


class NotesSummarizeRequest(NotesRequest):
    mode: Literal["short", "detailed", "bullets", "eli5", "exam_revision"] = "bullets"
    stream: bool = False


class NotesSummarizeResponse(BaseModel):
    summary: list[str]


class KeyTermItem(BaseModel):
    term: str
    definition: str


class KeyTermsResponse(BaseModel):
    terms: list[KeyTermItem]


class FlashcardItem(BaseModel):
    front: str
    back: str


class FlashcardsResponse(BaseModel):
    cards: list[FlashcardItem]


class MindMapNode(BaseModel):
    label: str
    children: list["MindMapNode"] = Field(default_factory=list)


class MindMapResponse(BaseModel):
    root: MindMapNode


class NotesTranslateRequest(NotesRequest):
    target_language: str = Field(default="Roman Urdu", max_length=32)


class NotesRewriteRequest(NotesRequest):
    style: str = Field(default="clear and structured", max_length=64)


class TextResultResponse(BaseModel):
    text: str


class ActionItemsResponse(BaseModel):
    items: list[str]


class CheatSheetResponse(BaseModel):
    title: str
    formulas_or_rules: list[str]
    key_concepts: list[str]
    quick_tips: list[str]


class NoteChunk(BaseModel):
    id: str
    text: str = Field(min_length=1, max_length=8000)


class NotesAskRequest(BaseAIRequest):
    question: str = Field(min_length=1, max_length=2000)
    chunks: list[NoteChunk] = Field(min_length=1, max_length=20)


class NotesAskResponse(BaseModel):
    answer: str
    citations: list[str] = Field(default_factory=list)


class HomeworkStepRequest(BaseAIRequest):
    problem: str = Field(min_length=1, max_length=6000)
    attempt: str = Field(default="", max_length=4000)
    reveal_full_solution: bool = False


class HomeworkStepResponse(BaseModel):
    hints: list[str]
    next_step: str
    full_solution: str | None = None


class EssayFeedbackRequest(BaseAIRequest):
    essay: str = Field(min_length=1, max_length=20000)
    rubric: str = Field(default="clarity, structure, grammar, argument", max_length=1000)


class EssayFeedbackResponse(BaseModel):
    score_out_of_10: float
    strengths: list[str]
    issues: list[str]
    improved_excerpt: str


class WeeklyReportRequest(BaseAIRequest):
    pass


class WeeklyReportResponse(BaseModel):
    headline: str
    wins: list[str]
    focus_areas: list[str]
    recommended_next_week: list[str]


class VisionOcrRequest(BaseAIRequest):
    image_base64: str = Field(min_length=10, max_length=800000)
    mime_type: str = Field(default="image/png", max_length=64)


class VisionOcrResponse(BaseModel):
    extracted_text: str
