# Student Helper AI — Stateless Backend & Next.js Frontend

## Architecture
- **Stateless Backend (`backend/`)**: FastAPI + LangChain v1 (`create_agent`, `ToolRuntime[RuntimeContext]`). Zero server database, zero checkpointer, zero disk writes, and metadata-only logging (`request_id`, `endpoint`, `latency_ms`, `status`).
- **Client-Owned State (`frontend/`)**: Next.js App Router + `localStorage` stores tasks, notes, study plans, quiz attempts, memories, and chat threads, sending `student_context` (~12k char priority cap) with each request. Write tools emit `client_action` SSE events for the browser to apply.

## Recommended Groq Models for `MODEL_STRUCTURED`
Per Groq's Structured Outputs (`json_schema` constrained decoding) documentation, these models support strict JSON schema output:
- `groq:openai/gpt-oss-120b` *(Recommended for `MODEL_STRUCTURED`)*
- `groq:openai/gpt-oss-20b` *(Fast default for `MODEL`)*
- `groq:meta-llama/llama-4-maverick-17b-128e-instruct`
- `groq:meta-llama/llama-4-scout-17b-16e-instruct`
- `groq:moonshotai/kimi-k2-instruct`

`generate_structured()` automatically falls back across `json_schema` → `function_calling` → `plain_json` (with fence stripping and trailing-comma repair) and returns a clean `502 {"error": "...", "retryable": true}` if all retries fail.

## Setup & Run
```bash
# Backend
cd backend
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Run backend tests
python3 -m pytest -v

# Frontend
cd ../frontend
npm install
npm run dev
```

## `curl` Examples

```bash
# 1. Health
curl -s http://localhost:8000/health

# 2. Chat Stream (SSE with student_context)
curl -N -X POST http://localhost:8000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"thread_id":"t1","message":"Which task did I finish?","language":"English","student_context":{"tasks":{"completed_recent":[{"title":"Finish RAG notes","completedAt":"2026-12-14"}]}}}'

# 3. Summarize Chat
curl -s -X POST http://localhost:8000/api/summarize-chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Explain RAG"},{"role":"assistant","content":"RAG retrieves docs before answering."}]}'

# 4. Extract Memories (PII-filtered & deduplicated)
curl -s -X POST http://localhost:8000/api/memory/extract \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"My exam is on 2026-12-20 and I prefer Roman Urdu."}]}'

# 5. Quiz (batched, max 5 per call)
curl -s -X POST http://localhost:8000/api/quiz \
  -H "Content-Type: application/json" \
  -d '{"topic":"LangChain","difficulty":"Beginner","count":5,"language":"English"}'

# 6. Study Plan & Daily Plan
curl -s -X POST http://localhost:8000/api/plan \
  -H "Content-Type: application/json" \
  -d '{"request":"LangChain and RAG, 2 hours each"}'

curl -s -X POST http://localhost:8000/api/plan/daily \
  -H "Content-Type: application/json" \
  -d '{"available_minutes":120,"focus":"Exam prep"}'

# 7. Notes AI
curl -s -X POST http://localhost:8000/api/notes/summarize \
  -H "Content-Type: application/json" \
  -d '{"notes":"LangChain v1 uses create_agent...","mode":"bullets","language":"Roman Urdu"}'

curl -s -X POST http://localhost:8000/api/notes/key-terms \
  -H "Content-Type: application/json" \
  -d '{"notes":"RAG combines retrieval with generation."}'

curl -s -X POST http://localhost:8000/api/notes/flashcards \
  -H "Content-Type: application/json" \
  -d '{"notes":"SSE streams token events over HTTP."}'

curl -s -X POST http://localhost:8000/api/notes/quiz \
  -H "Content-Type: application/json" \
  -d '{"note_text":"Agents call tools.","count":3}'

curl -s -X POST http://localhost:8000/api/notes/mind-map \
  -H "Content-Type: application/json" \
  -d '{"notes":"AI Agents: Tools, Memory, Planning."}'

curl -s -X POST http://localhost:8000/api/notes/translate \
  -H "Content-Type: application/json" \
  -d '{"notes":"Agents use tools.","target_language":"Roman Urdu"}'

curl -s -X POST http://localhost:8000/api/notes/rewrite \
  -H "Content-Type: application/json" \
  -d '{"notes":"agents r cool","style":"academic"}'

curl -s -X POST http://localhost:8000/api/notes/action-items \
  -H "Content-Type: application/json" \
  -d '{"notes":"Need to finish lab 2 and review RAG."}'

curl -s -X POST http://localhost:8000/api/notes/cheat-sheet \
  -H "Content-Type: application/json" \
  -d '{"notes":"Total hours = topics * hours_per_topic."}'

curl -s -X POST http://localhost:8000/api/notes/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"What creates an agent?","chunks":[{"id":"c1","text":"LangChain v1 uses create_agent."}]}'

# 8. Coaching & Vision OCR
curl -s -X POST http://localhost:8000/api/homework/step \
  -H "Content-Type: application/json" \
  -d '{"problem":"Solve 2x + 4 = 10","reveal_full_solution":false}'

curl -s -X POST http://localhost:8000/api/essay/feedback \
  -H "Content-Type: application/json" \
  -d '{"essay":"AI is transforming education by personalizing tutoring."}'

curl -s -X POST http://localhost:8000/api/report/weekly \
  -H "Content-Type: application/json" \
  -d '{"student_context":{"activity_digest":{"study_minutes":180,"quizzes_taken":3}}}'

curl -s -X POST http://localhost:8000/api/vision/ocr \
  -H "Content-Type: application/json" \
  -d '{"image_base64":"<base64>","mime_type":"image/png"}'
```
