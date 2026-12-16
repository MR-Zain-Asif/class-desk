# AGENTS.md — Student Helper AI

Ye file AI coding agents (Claude Code, Cursor, Copilot etc.) ke liye hai. Kaam shuru karne se pehle `SPEC.md`, `PLAN.md`, `TASKS.md` parho.

## Project
Student Helper AI: Next.js frontend + FastAPI/LangChain v1 backend. Agent class timings, AI terms, study plans, quizzes aur tasks handle karta hai.

## Workflow
1. `TASKS.md` mein agla unchecked task chuno (phase order mein).
2. Spec ki feature ID aur acceptance criteria dekho.
3. Chhota change karo, test chalao, phir task ko `[x]` karo.
4. Ek time par ek task. Spec se bahar ki cheez na banao; zaroorat ho to pehle `SPEC.md` update karo.

## Commands
```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
pytest

# Frontend
cd frontend
npm install
npm run dev          # http://localhost:3000
npm run lint
npm run build
```

## Backend rules (Python)
- LangChain **v1** API use karo: `from langchain.agents import create_agent`, `from langchain.tools import tool`.
- Model string format `"provider:model"`; default `MODEL` env var se aaye. Model naam hard-code mat karo.
- Har tool: **type hints + clear docstring** (model sirf docstring parhta hai). `config` aur `runtime` naam tool arguments mein reserved hain.
- Tools string wapas karein aur exceptions khud pakren (crash nahi).
- Memory: `checkpointer` + `thread_id`. Production ke liye `InMemorySaver` nahi.
- Structured output ke liye `response_format=PydanticModel`, jawab `result["structured_response"]` mein.
- Pydantic se har request validate karo. API keys kabhi log ya response mein nahi.

## Frontend rules (Next.js)
- App Router, TypeScript strict, Tailwind. Server Components default; `"use client"` sirf jahan state/events chahiye.
- Backend calls sirf `lib/api.ts` se. Components mein seedha `fetch` nahi.
- Backend URL `NEXT_PUBLIC_API_URL` se. Koi secret frontend mein nahi.
- Har async UI ke liye loading, error aur empty state.
- Components chhote aur reusable (`ChatBubble`, `PlanCard`, `QuizCard`).
- Accessibility: labels, keyboard focus, sahi contrast.

## Code style
- Python: type hints, `ruff` format, functions chhote.
- TypeScript: `any` nahi, Zod se API responses validate karo.
- Commit messages chhote aur wazeh, jaise `feat(chat): stream tokens via SSE`.

## Don'ts
- `.env` commit mat karo.
- Slide ki typo mat copy karo: `"claude:gpt-5.5"` galat hai, sahi `"openai:gpt-5.5"`.
- Tool data (schedule/glossary) ko model ki yaaddasht par mat chhodo.
- Bina test ke task ko complete mark mat karo.

## Done ki definition
Acceptance criteria pass, lint/build clean, `TASKS.md` update, aur agar behavior badla ho to `SPEC.md` bhi.
