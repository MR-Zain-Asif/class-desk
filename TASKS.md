# Student Helper AI — Tasks

Format: `[ ]` baqi, `[x]` mukammal. Har task ka ID spec ke feature se linked hai.

## Phase 0 — Setup
- [x] T0.1 Folder structure banao (`backend/`, `frontend/`)
- [x] T0.2 `git init`, `.gitignore` (`.env`, `node_modules`, `__pycache__`)
- [x] T0.3 `main.py` ko `tools.py`, `agents.py`, `schemas.py`, `data.py` mein todo
- [x] T0.4 `requirements.txt` update: `fastapi`, `uvicorn[standard]`, `sse-starlette`

## Phase 1 — Backend MVP
- [x] T1.1 FastAPI app + `/health`
- [x] T1.2 CORS (sirf `http://localhost:3000`)
- [x] T1.3 `POST /api/chat/stream` SSE (token, tool_call, done, error)
- [x] T1.4 `POST /api/plan` -> `StudyPlan`
- [x] T1.5 `GET /api/schedule`, `GET /api/glossary`
- [x] T1.6 Tool errors ko string mein handle karo
- [x] T1.7 Acceptance tests 1–5 (pytest ya curl script)

## Phase 2 — Frontend MVP
- [x] T2.1 `npx create-next-app@latest frontend` (TS, Tailwind, App Router)
- [x] T2.2 shadcn/ui setup, base layout, navbar
- [x] T2.3 `lib/api.ts` — SSE reader helper
- [x] T2.4 `/chat` page: message list, input, send button
- [x] T2.5 Streaming render + tool-call badge
- [x] T2.6 `thread_id` localStorage mein (F5), "New chat" button
- [x] T2.7 Schedule sidebar card (F2)
- [x] T2.8 `/plan` page + `PlanCard` (F6)
- [x] T2.9 Loading, error, empty states

## Phase 3 — Extra features
- [x] T3.1 `quiz_question` tool + `Quiz` schema + `POST /api/quiz` (F7)
- [x] T3.2 `/quiz` page: MCQ flow, score, explanations
- [x] T3.3 Flashcards component, glossary se (F8)
- [x] T3.4 `POST /api/summarize` + `/notes` page (F9)
- [x] T3.5 Task tools (`add_task`, `list_tasks`, `complete_task`) + `/api/tasks` (F10)
- [x] T3.6 `/tasks` page
- [x] T3.7 Middleware: `ModelCallLimitMiddleware`, `SummarizationMiddleware`, `PIIMiddleware` (F15)

## Phase 4 — Polish
- [ ] T4.1 SQLite checkpointer + chat history sidebar (F12)
- [ ] T4.2 Dashboard + Recharts (F11)
- [ ] T4.3 Settings: provider switcher (F13)
- [ ] T4.4 English / Roman Urdu toggle (F14)
- [ ] T4.5 Voice input (F16)
- [ ] T4.6 Simple login (F17)
- [ ] T4.7 Dark mode, mobile responsive, accessibility pass

## Phase 5 — Test aur deploy
- [ ] T5.1 Backend pytest (tools, endpoints)
- [ ] T5.2 Frontend smoke tests (Playwright)
- [ ] T5.3 LangSmith tracing on karo (optional)
- [ ] T5.4 README: setup + run
- [ ] T5.5 Deploy: Vercel (frontend) + Railway/Render (backend)
- [ ] T5.6 Production env vars aur CORS update

## Stretch ideas
- [ ] Human-in-the-loop approval (task delete se pehle)
- [ ] Teacher admin page (schedule/glossary edit)
- [ ] PDF notes upload + RAG
- [ ] Multi-agent: alag "quiz master" subagent
