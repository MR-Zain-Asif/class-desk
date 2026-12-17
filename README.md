<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:10b981,100:0ea5e9&height=220&section=header&text=Class%20Desk&fontSize=64&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Student%20Helper%20AI%20%E2%80%A2%20Local-first%20study%20workspace&descAlignY=60&descSize=18" alt="Class Desk banner" />

<a href="https://github.com/MR-Zain-Asif/class-desk">
  <img src="https://readme-typing-svg.herokuapp.com?font=Inter&weight=600&size=22&duration=3000&pause=900&color=10B981&center=true&vCenter=true&width=700&lines=Your+AI+tutor%2C+notes%2C+quizzes+%26+planner+in+one+place;100%25+stateless+backend.+Your+data+stays+in+your+browser.;Streaming+chat+with+tools%2C+memory+and+Undo;English+%E2%80%A2+Roman+Urdu+%E2%80%A2+Urdu" alt="Typing animation" />
</a>

<br/>

[![Live Frontend](https://img.shields.io/badge/Live-Frontend-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://class-desk-ten.vercel.app)
[![Backend Health](https://img.shields.io/badge/Backend-Health-0ea5e9?style=for-the-badge&logo=fastapi&logoColor=white)](https://backend-dun-chi-67.vercel.app/health)
[![Repo](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/MR-Zain-Asif/class-desk)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Stateless-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=flat-square&logo=python&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-v1-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![Pydantic](https://img.shields.io/badge/Pydantic-v2-E92063?style=flat-square&logo=pydantic&logoColor=white)

**[Live Demo](https://class-desk-ten.vercel.app)** · **[Features](#-features)** · **[Architecture](#-architecture)** · **[Setup](#-local-setup)** · **[API](#-api-reference)** · **[Deploy](#-deploying-on-vercel)**

</div>

---

## 📖 About

**Class Desk** is a full-stack, local-first AI study workspace built with **Next.js (App Router)**, **FastAPI** and **LangChain v1** (`create_agent` + `ToolRuntime`). It has a clean, minimal light UI and a **100% stateless backend**.

> 🔒 **Privacy by design:** all student data (chats, notes, tasks, flashcards, quiz history and memories) lives in the browser's `localStorage`. It is sent per request as a prioritized `student_context`. The backend has no database, no checkpointer and no content logs.

<div align="center">

<!-- Replace with your own screenshot or GIF -->
<!-- <img src="docs/screenshots/chat.gif" alt="Class Desk chat demo" width="860" /> -->

</div>

---

## ✨ Features

### 💬 AI Study Chat (`/chat`)

| | |
|---|---|
| ⚡ **SSE Token Streaming** | Real-time events (`token`, `tool_call`, `client_action`, `done`, `error`) with a blinking caret, stop button and jump-to-latest pill |
| 🧠 **Stateless Context & Memory** | Sends a ~12k-character prioritized `student_context` built with **MiniSearch** (relevance + recency boost), with a collapsible **Used memory** row and source links |
| 🛠️ **Client Actions with Undo** | Write tools (`add_task`, `complete_task`, `save_memory`, `forget_memory`, `create_flashcards`, `schedule_study_block`) emit `client_action` events applied locally, with an **Undo** toast |
| 🎛️ **Modes & Power Controls** | Tutor · Homework helper · Exam prep · ELI5 · Roman Urdu |
| ⌨️ **Slash commands & mentions** | `/quiz` `/plan` `/summarize` `/flashcards` `/remember` `/forget` · `@note:title` mentions · voice input |
| 📌 **Context panel** | Collapsible right panel with Schedule, Tasks, Progress and a Pomodoro timer |

### 🗂️ Study Tools & Pages (15 routes)

| Route | Description |
|---|---|
| `/` | Landing overview with product preview and core capabilities |
| `/chat` | Streaming AI tutor with tool steps, markdown/code blocks and context panel |
| `/notes` | 3-pane workspace: note list, autosaved markdown editor, AI panel (Summary, Key terms, Flashcards, Quiz, SVG Mind map, Chunked Ask with citations, Image OCR) |
| `/quiz` | Batched MCQ generator (topic, note or weak topics), 1-4 keyboard shortcuts, score ring, wrong-answer review, full history table |
| `/flashcards` | Spaced-repetition decks using the **SM-2** algorithm (Again / Hard / Good / Easy, keys 1-4) |
| `/tasks` | Grouped by Overdue, Today, Upcoming, Done, with natural date quick-add, priority dots, drag-to-reorder and completion timestamps |
| `/planner` | Exam countdowns, scheduled study blocks and AI daily plan generator (`/api/plan/daily`) |
| `/plan` | Topic tagger + hours-per-topic study timeline with Save to Tasks and PDF export |
| `/focus` | Pomodoro timer (25m Focus / 5m Break) that logs sessions to the activity timeline |
| `/memory` | Student profile, exam/topic mastery overview, searchable memories and chat summary timeline |
| `/activity` | Filterable chronological log of every completed task, quiz, note and study session |
| `/dashboard` | Study hours bar chart, quiz score trend, 4-step streak heatmap, weak topics and downloadable Weekly AI Report |
| `/homework` | Step-by-step problem solver (hints first, full solution only when requested) |
| `/writing` | Essay rubric scorer with strengths, issues and improved excerpt |
| `/settings` | Language (English / Roman Urdu / Urdu), model provider, storage quota meter, JSON export/import (merge or replace), keyboard shortcuts |

---

## 🏗️ Architecture

```mermaid
flowchart TD
    A["🌐 Browser<br/>Next.js · Zustand Persist · localStorage · MiniSearch"] -->|"POST /api/*<br/>message, mode, language, student_context"| B

    subgraph B["⚙️ FastAPI Backend — 100% Stateless (no DB, no checkpointer, no content logs)"]
        direction TB
        R["routers/<br/>chat · study · notes · coaching"]
        S["services/<br/>notes summarizer · memory extractor · OCR · coaching"]
        G["agents/<br/>LangChain v1 create_agent<br/>ToolRuntime[RuntimeContext]"]
        T["tools/<br/>context read tools + client_action write tools"]
        C["core/<br/>structured.py · context.py (~12k cap) · sse.py"]
        R --> G
        R --> S
        G --> T
        S --> C
        G --> C
    end

    B --> L["🤖 LLM Provider<br/>Groq · OpenAI · Anthropic · Google"]
    B -. "SSE stream + client_action events" .-> A
```

### 🛡️ Reliable Structured Output (`core/structured.py`)

Every structured endpoint (`/api/quiz`, `/api/plan`, `/api/notes/*`, `/api/summarize-chat`, ...) uses `generate_structured()`:

- **3-tier fallback chain:** native `json_schema` → `function_calling` → `plain_json` (strips markdown fences, extracts the first JSON block, repairs trailing commas, validates with Pydantic).
- **Parallel batching:** quizzes over 5 questions are split into batches of ≤5 (max 3 concurrent) with deduplication and top-up validation.
- **Clean error handling:** never leaks raw `400 json_validate_failed` errors. Retries up to 2 times with validation feedback, then returns a clean `502 {"error": "...", "retryable": true}`.

---

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Zustand (persist), Zod, lucide-react, Recharts, react-markdown, remark-gfm, react-syntax-highlighter, cmdk, sonner, MiniSearch, date-fns |
| **Backend** | Python 3.12+, FastAPI, Uvicorn, sse-starlette, LangChain v1 (`create_agent`, `ToolRuntime`), Pydantic v2, langchain-groq, langchain-openai, langchain-anthropic, langchain-google-genai |
| **Hosting** | Vercel (two projects from one repo) |

---

## 📁 Project Structure

```text
class-desk/
├── backend/
│   ├── main.py              # FastAPI app, CORS, body limit, rate limit, metadata-only logging
│   ├── vercel.json          # Vercel Python deployment config
│   ├── requirements.txt
│   ├── .env.example
│   ├── core/                # config.py, context.py, structured.py, sse.py
│   ├── schemas/             # Pydantic request/response & structured models
│   ├── tools/               # Read tools (ToolRuntime) & client_action write tools
│   ├── agents/              # Stateless LangChain v1 create_agent factory
│   ├── services/            # Map-reduce notes AI, memory extract, OCR, coaching
│   ├── routers/             # chat.py, study.py, notes.py, coaching.py
│   └── tests/               # pytest suite (context, structured fallback, acceptance 1-5)
└── frontend/
    ├── app/                 # 15 App Router pages + globals.css + layout.tsx
    ├── components/          # AppShell, Sidebar, TopBar, CommandPalette, ChatMessage, ...
    ├── lib/                 # storage.ts, store.ts, context.ts, api.ts, __tests__/
    ├── types/               # Strict TypeScript domain interfaces
    ├── .env.example
    └── package.json
```

---

## 🚀 Local Setup

### 1️⃣ Backend

```bash
cd backend
cp .env.example .env
# Add your API key (e.g. GROQ_API_KEY) in .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

<details>
<summary><b>🤖 Recommended Groq models (backend/.env)</b></summary>

<br/>

- `MODEL=groq:openai/gpt-oss-20b` (fast default for chat)
- `MODEL_STRUCTURED=groq:openai/gpt-oss-120b` (recommended for strict `json_schema` structured outputs)

Other Groq models supporting `json_schema`:
`meta-llama/llama-4-maverick-17b-128e-instruct`, `meta-llama/llama-4-scout-17b-16e-instruct`, `moonshotai/kimi-k2-instruct`

</details>

### 2️⃣ Frontend

```bash
cd frontend
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```

Open **http://localhost:3000** 🎉

> ⚠️ Never commit `.env` or `.env.local`. API keys stay on the backend only.

---

## 🧪 Testing

```bash
# Backend unit & acceptance tests (10 tests)
cd backend
python3 -m pytest -v

# Frontend TypeScript, lint, and production build
cd ../frontend
npx tsc --noEmit
npm run lint
npm run build
```

---

## ☁️ Deploying on Vercel

Deploy as **two Vercel projects** from the same GitHub repository:

| Project | Root Directory | Environment Variables |
|---|---|---|
| 🖥️ **Backend** | `backend` | `MODEL`, `MODEL_STRUCTURED`, `GROQ_API_KEY`, `CORS_ORIGINS=https://<your-frontend>.vercel.app,http://localhost:3000` |
| 🎨 **Frontend** | `frontend` | `NEXT_PUBLIC_API_URL=https://<your-backend>.vercel.app` (redeploy after setting) |

---

## 📡 API Reference

<details>
<summary><b>❤️ Health check</b></summary>

```bash
curl -s http://localhost:8000/health
```

</details>

<details>
<summary><b>💬 Streaming chat (SSE)</b></summary>

```bash
curl -N -X POST http://localhost:8000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"thread_id":"t1","message":"Which task did I finish?","language":"English","student_context":{"tasks":{"completed_recent":[{"title":"Finish RAG notes","completedAt":"2026-12-14"}]}}}'
```

</details>

<details>
<summary><b>📝 Batched quiz generation</b></summary>

```bash
curl -s -X POST http://localhost:8000/api/quiz \
  -H "Content-Type: application/json" \
  -d '{"topic":"LangChain","difficulty":"Beginner","count":5,"language":"English"}'
```

</details>

<details>
<summary><b>📚 Notes summarization (map-reduce for long notes)</b></summary>

```bash
curl -s -X POST http://localhost:8000/api/notes/summarize \
  -H "Content-Type: application/json" \
  -d '{"notes":"LangChain v1 uses create_agent...","mode":"bullets","language":"Roman Urdu"}'
```

</details>

<details>
<summary><b>🗓️ Study plan & daily plan</b></summary>

```bash
curl -s -X POST http://localhost:8000/api/plan \
  -H "Content-Type: application/json" \
  -d '{"request":"LangChain and RAG, 2 hours each"}'
```

</details>

<details>
<summary><b>🧮 Homework helper (hints first)</b></summary>

```bash
curl -s -X POST http://localhost:8000/api/homework/step \
  -H "Content-Type: application/json" \
  -d '{"problem":"Solve 2x + 4 = 10","reveal_full_solution":false}'
```

</details>

---

## 🔐 Design Principles

- **Local-first:** your data never leaves your browser except inside the per-request `student_context`.
- **Stateless backend:** no DB, no checkpointer, no content logs (metadata-only logging).
- **Safe writes:** every AI write action is applied on the client and can be undone.
- **Resilient AI output:** 3-tier structured output fallback, so users never see raw provider errors.
- **Multilingual:** English, Roman Urdu and Urdu.

---

## 🤝 Contributing

1. Fork the repo and create a branch: `git switch -c feature/my-feature`
2. Make your changes and run the tests (see [Testing](#-testing))
3. Open a pull request

---

<div align="center">

**Built with ❤️ by [MR-Zain-Asif](https://github.com/MR-Zain-Asif)**

⭐ If you like Class Desk, give it a star!

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0ea5e9,100:10b981&height=120&section=footer" alt="footer" />

</div>
