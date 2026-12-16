# Student Helper AI — Specification

## 1. Overview
Student Helper AI ek web app hai jahan student ek AI teacher se baat karta hai. Agent class timings batata hai, AI terms samjhata hai, study plan banata hai, quiz leta hai, aur conversation yaad rakhta hai.

- **Frontend:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Backend:** Python, FastAPI + LangChain v1 (`create_agent`)
- **Base code:** `main.py` (3 tools + memory + StudyPlan) jo pehle se bana hua hai

## 2. Goals
1. Beginner-friendly chat jo jawab typing ki tarah stream ho.
2. Agent tools use kare, andaza na lagaye (schedule, glossary, hours, quiz).
3. Structured output: study plan aur quiz typed JSON mein aaye, UI cards mein dikhe.
4. Conversation memory: "What's my name?" jaisa sawal kaam kare.
5. Model provider ek `.env` variable se badal sake.

## 3. Non-goals (abhi ke liye)
- Payments, teacher/admin dashboard, mobile app.
- Production-grade auth (Phase 4 mein sirf simple login).

## 4. Users
| User | Zaroorat |
|------|----------|
| Student (beginner) | Simple jawab, timings, study plan, practice quiz |
| Teacher (later) | Course schedule aur glossary edit karna |

## 5. Features

### MVP (Phase 1–2)
| ID | Feature | Detail |
|----|---------|--------|
| F1 | Chat | Streaming chat UI, message bubbles, loading state, error state |
| F2 | Course schedule | Tool `course_schedule`; sidebar mein timetable card bhi |
| F3 | Glossary | Tool `define_term`; unknown term par "Not in glossary" |
| F4 | Study hours | Tool `study_hours` (topics x hours) |
| F5 | Memory | Har browser session ka apna `thread_id` |
| F6 | Study Plan | `/plan` page: topics + hours do, `StudyPlan` card milta hai |

### Extra features (Phase 3+)
| ID | Feature | Detail |
|----|---------|--------|
| F7 | Quiz generator | Tool `quiz_question` + `/quiz` page; MCQ, score, explanation |
| F8 | Flashcards | Glossary aur quiz se flip cards |
| F9 | Notes summarizer | Student notes paste kare, agent bullet summary de |
| F10 | Task / deadline tracker | Tools `add_task`, `list_tasks`, `complete_task`; todo list UI |
| F11 | Progress dashboard | Study hours, quiz scores, completed tasks ke charts |
| F12 | Chat history | Purani chats sidebar mein (SQLite checkpointer) |
| F13 | Provider switcher | Settings se OpenAI / Anthropic / Google chunna |
| F14 | Roman Urdu / English toggle | System prompt language ke hisab se badle |
| F15 | Guardrails | `ModelCallLimitMiddleware`, `PIIMiddleware`, summarization lambi chats ke liye |
| F16 | Voice input | Browser Web Speech API se bolkar sawal |
| F17 | Login | Simple email login, har student ka apna data |

## 6. Architecture (Stateless)
```
Browser (Next.js + localStorage)
   |  fetch + student_context + SSE stream (token, tool_call, client_action, done, error)
   v
FastAPI  /api/*  (stateless: no DB, no checkpointer, no content logs)
   |- routers/   (chat, study, notes, coaching)
   |- services/  (map-reduce notes, memory extract, coaching, OCR)
   |- core/      (structured.py 3-tier fallback, context.py ~12k cap, sse.py)
   |- agents/    (LangChain v1 create_agent with ToolRuntime[RuntimeContext])
   v
LLM provider (Groq / OpenAI / Anthropic / Google)
```

## 7. API contract
| Method | Path | Body | Response |
|--------|------|------|----------|
| GET | `/health` | — | `{status:"ok"}` |
| POST | `/api/chat/stream` | `{thread_id, message}` | SSE: `token`, `tool_call`, `done`, `error` events |
| POST | `/api/plan` | `{request}` | `StudyPlan` JSON |
| POST | `/api/quiz` | `{topic, count}` | `Quiz` JSON |
| POST | `/api/summarize` | `{notes}` | `{summary: string[]}` |
| GET | `/api/schedule` | — | `{courses:[{name, timing}]}` |
| GET | `/api/glossary` | — | `{terms:[{term, meaning}]}` |
| GET/POST/PATCH | `/api/tasks` | task fields | task list / task |

## 8. Data models
```python
class StudyPlan(BaseModel):
    topics: list[str]
    hours_per_topic: float
    total_hours: float
    tip: str

class QuizQuestion(BaseModel):
    question: str
    options: list[str]        # 4 options
    answer_index: int         # 0-3
    explanation: str

class Quiz(BaseModel):
    topic: str
    questions: list[QuizQuestion]

class Task(BaseModel):
    id: str
    title: str
    due: str | None
    done: bool = False
```

## 9. UI pages
| Route | Purpose |
|-------|---------|
| `/` | Landing + "Start chatting" |
| `/chat` | Main chat, sidebar (schedule, quick prompts) |
| `/plan` | Study plan form + result card |
| `/quiz` | Topic choose, MCQ flow, score |
| `/notes` | Notes summarizer |
| `/tasks` | Task tracker |
| `/dashboard` | Progress charts |
| `/settings` | Provider, language |

UI rules: mobile-first, dark/light mode, keyboard accessible, loading skeletons, har error ka friendly message.

## 10. Non-functional requirements
- Pehla token 2 second ke andar stream shuru ho (model par depend).
- API keys sirf backend `.env` mein; frontend mein kabhi nahi.
- CORS sirf frontend origin ke liye.
- Har endpoint par input validation (Pydantic).
- Tool errors agent ko string mein wapas jayein, server crash na ho.

## 11. Acceptance criteria (MVP)
1. "When is the LangChain class?" par `course_schedule` call ho aur "Sat, 3-6 PM" aaye.
2. "I'm Ali" ke baad "What's my name?" par "Ali" aaye.
3. "5 topics, 1.5 hours each" par `study_hours` call ho, 7.5 hours aaye.
4. `/plan` hamesha valid `StudyPlan` return kare, UI card dikhe.
5. Naya `thread_id` = fresh memory.
6. Provider `.env` se badal jaye, code change ke baghair.

## 12. Risks
| Risk | Mitigation |
|------|------------|
| Model name badal jata hai | `MODEL` env var, provider docs se naam copy |
| Lambi chat mein token cost | `SummarizationMiddleware` |
| Agent loop atak jaye | `ModelCallLimitMiddleware` |
| Wrong/hallucinated timings | Tool data hi source of truth, prompt mein rule |
