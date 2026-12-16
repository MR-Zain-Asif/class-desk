# Student Helper AI — Implementation Plan

## Tech stack
| Layer | Choice | Wajah |
|-------|--------|-------|
| Frontend | Next.js 15+ (App Router), TypeScript, Tailwind, shadcn/ui | Fast UI, routing, components |
| Backend | FastAPI, Uvicorn | Python agent ke saath natural fit, SSE easy |
| Agent | LangChain v1 `create_agent` | Course ka main topic |
| Memory | `InMemorySaver` pehle, phir SQLite checkpointer | Learning se production tak |
| Validation | Pydantic (backend), Zod (frontend) | Typed contracts |
| Charts | Recharts | Dashboard |
| Tracing | LangSmith (optional) | Agent debug |

## Folder structure
```
student_helper/
├── AGENTS.md
├── SPEC.md
├── PLAN.md
├── TASKS.md
├── backend/
│   ├── main.py            # FastAPI app
│   ├── agents.py          # chat_agent, planner, quiz_agent
│   ├── tools.py           # sab @tool functions
│   ├── schemas.py         # Pydantic models
│   ├── data.py            # SCHEDULE, GLOSSARY
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── app/               # pages (chat, plan, quiz, ...)
    ├── components/        # ChatBubble, PlanCard, QuizCard ...
    ├── lib/api.ts         # backend calls + SSE reader
    └── package.json
```

## Phases

### Phase 0 — Setup (0.5 din)
Monorepo folders, git init, `.env.example`, `main.py` ko `tools.py` / `agents.py` / `schemas.py` mein todna.
**Done jab:** `python -c "import agents"` chal jaye.

### Phase 1 — Backend MVP (1 din)
FastAPI app, `/health`, `/api/chat/stream` (SSE), `/api/plan`, `/api/schedule`, `/api/glossary`. CORS.
**Done jab:** `curl` se stream aur plan kaam karein, acceptance criteria 1–5 pass.

### Phase 2 — Frontend MVP (1.5 din)
`create-next-app`, layout, `/chat` page, streaming reader, `thread_id` localStorage mein, `/plan` page, schedule sidebar.
**Done jab:** browser mein chat stream ho, plan card dikhe.

### Phase 3 — Extra features (2 din)
Quiz (F7), flashcards (F8), notes summarizer (F9), tasks (F10), guardrail middleware (F15).
**Done jab:** har feature ka page aur tool kaam kare.

### Phase 4 — Polish (1.5 din)
Dashboard (F11), chat history (F12), provider switcher (F13), language toggle (F14), voice (F16), simple login (F17), dark mode, mobile fixes.

### Phase 5 — Test aur deploy (1 din)
Backend tests (pytest), frontend smoke tests, README, deploy: frontend Vercel, backend Railway / Render, env vars set.

## Streaming design
FastAPI `agent.astream(..., stream_mode="messages")` se token le kar SSE events bhejta hai:
```
event: token      data: {"text": "Hel"}
event: tool_call  data: {"name": "course_schedule", "args": {...}}
event: done       data: {}
```
Next.js `fetch` + `ReadableStream` se parse karta hai, aur tool call ka chhota badge ("Checking schedule...") dikhata hai.

## Key decisions
1. **Alag backend:** agent Python mein hai, isliye Next.js se seedha nahi, FastAPI ke through.
2. **Tools hi truth:** schedule/glossary data tools se aata hai, model se nahi.
3. **Structured output** plan aur quiz ke liye, taake UI cards ban sakein.
4. **Ek `MODEL` env var** provider badalne ke liye.
5. **Pehle in-memory**, phir SQLite. Over-engineering nahi.

## Open questions
- Login kis tarah ka ho (email magic link ya simple password)?
- Real class timings ka source kya hoga (hard-coded, JSON file, ya admin page)?
- Backend kahan deploy hoga?
