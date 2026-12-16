"""Phase 3 backend tests for quiz, summarize, tasks, and middleware."""

import sys
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import main  # noqa: E402
from data import CHAT_HISTORY, GLOSSARY, SCHEDULE, TASKS_STORE  # noqa: E402
from schemas import Quiz, QuizQuestion, SummarizeResponse  # noqa: E402
from tools import (  # noqa: E402
    add_course,
    add_glossary_term,
    add_task,
    complete_task,
    define_term,
    list_tasks,
    quiz_question,
)


def test_quiz_tool_and_endpoint(monkeypatch: Any) -> None:
    q_text = quiz_question.invoke({"topic": "LangChain"})
    assert "create_agent" in q_text

    missing = quiz_question.invoke({"topic": "QuantumUnderwaterBasketWeaving"})
    assert "No preset question" in missing

    class FakeQuizAgent:
        async def ainvoke(self, _payload: dict[str, Any]) -> dict[str, Any]:
            return {
                "structured_response": Quiz(
                    topic="LangChain",
                    questions=[
                        QuizQuestion(
                            question="Which function creates an agent in LangChain v1?",
                            options=[
                                "create_agent",
                                "make_agent",
                                "old_chain",
                                "run_llm",
                            ],
                            answer_index=0,
                            explanation="LangChain v1 uses create_agent.",
                        )
                    ],
                )
            }

    monkeypatch.setattr(main, "get_quiz_agent", lambda: FakeQuizAgent())
    client = TestClient(main.app)
    res = client.post("/api/quiz", json={"topic": "LangChain", "count": 1})
    assert res.status_code == 200
    quiz = Quiz.model_validate(res.json())
    assert quiz.topic == "LangChain"
    assert len(quiz.questions) == 1


def test_summarize_endpoint(monkeypatch: Any) -> None:
    class FakeSummarizer:
        async def ainvoke(self, _payload: dict[str, Any]) -> dict[str, Any]:
            return {
                "structured_response": SummarizeResponse(
                    summary=["Point 1: Use create_agent", "Point 2: Tools return strings"]
                )
            }

    monkeypatch.setattr(main, "get_summarizer_agent", lambda: FakeSummarizer())
    client = TestClient(main.app)
    res = client.post("/api/summarize", json={"notes": "Long lecture notes..."})
    assert res.status_code == 200
    assert len(res.json()["summary"]) == 2


def test_task_tools_and_endpoints(monkeypatch: Any) -> None:
    import data as data_mod

    monkeypatch.setattr(data_mod, "save_storage", lambda: None)
    TASKS_STORE.clear()
    added = add_task.invoke({"title": "Finish LangChain lab", "due": "Saturday"})
    assert "Finish LangChain lab" in added

    listed = list_tasks.invoke({"include_done": True})
    assert "Finish LangChain lab" in listed

    completed = complete_task.invoke({"task_id_or_title": "LangChain lab"})
    assert "Completed task" in completed

    client = TestClient(main.app)
    res_create = client.post(
        "/api/tasks", json={"title": "Review RAG notes", "due": "Monday"}
    )
    assert res_create.status_code == 201
    task_id = res_create.json()["id"]

    res_patch = client.patch(f"/api/tasks/{task_id}", json={"done": True})
    assert res_patch.status_code == 200
    assert res_patch.json()["done"] is True

    res_list = client.get("/api/tasks")
    assert res_list.status_code == 200
    assert len(res_list.json()["tasks"]) == 2


def test_agentic_ai_glossary_and_add_course_automation(monkeypatch: Any) -> None:
    import data as data_mod

    monkeypatch.setattr(data_mod, "save_storage", lambda: None)
    TASKS_STORE.clear()
    # Agentic AI is in default glossary
    defn = define_term.invoke({"term": "Agentic AI"})
    assert "Agentic AI" in defn

    # add_course adds to schedule AND auto-creates a prep task
    res_course = add_course.invoke(
        {"course_name": "Deep Learning", "timing": "Fri, 4-6 PM", "auto_create_task": True}
    )
    assert "Deep Learning" in res_course
    assert SCHEDULE["Deep Learning"] == "Fri, 4-6 PM"
    assert any("Prepare for Deep Learning class" in t.title for t in TASKS_STORE.values())

    # add_glossary_term adds new term
    res_gloss = add_glossary_term.invoke(
        {"term": "MCP", "meaning": "Model Context Protocol for connecting tools."}
    )
    assert "MCP" in res_gloss
    assert "MCP" in GLOSSARY

    # POST /api/schedule & POST /api/glossary
    client = TestClient(main.app)
    s_res = client.post("/api/schedule", json={"name": "AI Ethics", "timing": "Wed, 7-8 PM"})
    assert s_res.status_code == 201
    g_res = client.post(
        "/api/glossary",
        json={"term": "LangSmith", "meaning": "Observability platform for LLM apps."},
    )
    assert g_res.status_code == 201

    # Chat history helper
    from data import append_chat_turn, get_chat_history

    CHAT_HISTORY.pop("persist-test", None)
    append_chat_turn("persist-test", "user", "My favorite topic is Agentic AI")
    assert len(get_chat_history("persist-test")) == 1
