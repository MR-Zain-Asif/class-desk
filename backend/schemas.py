"""Pydantic schemas for API requests, responses, and structured agent outputs."""

from pydantic import BaseModel, Field


class StudyPlan(BaseModel):
    """Structured study plan returned by the planner agent."""

    topics: list[str] = Field(description="List of study topics covered in the plan.")
    hours_per_topic: float = Field(gt=0, description="Hours allocated per topic.")
    total_hours: float = Field(gt=0, description="Total study hours across all topics.")
    tip: str = Field(description="A concise, practical study tip for the student.")


class ChatRequest(BaseModel):
    """Incoming chat message payload."""

    thread_id: str = Field(min_length=1, max_length=128)
    message: str = Field(min_length=1, max_length=4000)


class PlanRequest(BaseModel):
    """Incoming study plan generation request."""

    request: str = Field(min_length=1, max_length=2000)


class ScheduleItem(BaseModel):
    """Single course timing entry."""

    name: str
    timing: str


class ScheduleResponse(BaseModel):
    """Course schedule response."""

    courses: list[ScheduleItem]


class GlossaryItem(BaseModel):
    """Single glossary term entry."""

    term: str
    meaning: str


class GlossaryResponse(BaseModel):
    """Glossary terms response."""

    terms: list[GlossaryItem]


class QuizQuestion(BaseModel):
    """Single multiple-choice quiz question."""

    question: str
    options: list[str] = Field(min_length=4, max_length=4)
    answer_index: int = Field(ge=0, le=3)
    explanation: str


class Quiz(BaseModel):
    """Structured quiz output."""

    topic: str
    questions: list[QuizQuestion]


class QuizRequest(BaseModel):
    """Incoming quiz generation request."""

    topic: str = Field(min_length=1, max_length=200)
    count: int = Field(default=3, ge=1, le=10)


class SummarizeRequest(BaseModel):
    """Incoming notes summarization request."""

    notes: str = Field(min_length=1, max_length=12000)


class SummarizeResponse(BaseModel):
    """Bullet-point summary of student notes."""

    summary: list[str]


class Task(BaseModel):
    """Student task or assignment deadline."""

    id: str
    title: str
    due: str | None = None
    done: bool = False


class TaskCreate(BaseModel):
    """Payload to create a new task."""

    title: str = Field(min_length=1, max_length=200)
    due: str | None = Field(default=None, max_length=100)


class TaskUpdate(BaseModel):
    """Payload to update an existing task."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    due: str | None = Field(default=None, max_length=100)
    done: bool | None = None


class TaskListResponse(BaseModel):
    """Task list response."""

    tasks: list[Task]

