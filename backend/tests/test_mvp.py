"""MVP acceptance tests for Student Helper AI backend."""

import json
import sys
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient
from langchain.agents import create_agent
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from langgraph.checkpoint.memory import InMemorySaver

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import main  # noqa: E402
import data  # noqa: E402
from schemas import StudyPlan  # noqa: E402
from tools import course_schedule, define_term, study_hours  # noqa: E402


def _isolate_storage(monkeypatch: Any) -> None:
    monkeypatch.setattr(data, "save_storage", lambda: None)
    monkeypatch.setitem(data.SCHEDULE, "LangChain", "Sat, 3-6 PM")


class ScriptedToolChatModel(BaseChatModel):
    """Deterministic chat model for testing real create_agent tool calls and memory."""

    @property
    def _llm_type(self) -> str:
        return "scripted-test"

    def bind_tools(self, tools: Any, **kwargs: Any) -> "ScriptedToolChatModel":
        return self

    def with_structured_output(self, schema: Any, **kwargs: Any) -> Any:
        return self

    def _generate(
        self,
        messages: list[BaseMessage],
        stop: list[str] | None = None,
        run_manager: Any = None,
        **kwargs: Any,
    ) -> ChatResult:
        last = messages[-1]
        if last.type == "tool":
            return ChatResult(
                generations=[ChatGeneration(message=AIMessage(content=f"Answer: {last.content}"))]
            )

        text = str(last.content).lower()
        if "langchain" in text and "class" in text:
            msg = AIMessage(
                content="",
                tool_calls=[
                    {"id": "tc_sched", "name": "course_schedule", "args": {"course_name": "LangChain"}}
                ],
            )
        elif "5 topics" in text and "1.5" in text:
            msg = AIMessage(
                content="",
                tool_calls=[
                    {
                        "id": "tc_hours",
                        "name": "study_hours",
                        "args": {"topics": 5, "hours_per_topic": 1.5},
                    }
                ],
            )
        elif "what's my name" in text:
            all_text = " ".join(str(m.content) for m in messages[:-1])
            if "Ali" in all_text:
                msg = AIMessage(content="Your name is Ali.")
            else:
                msg = AIMessage(content="I don't know your name yet.")
        elif "i'm ali" in text:
            msg = AIMessage(content="Nice to meet you, Ali!")
        else:
            msg = AIMessage(content="Hello! How can I help you study?")

        return ChatResult(generations=[ChatGeneration(message=msg)])


def _parse_sse(raw: str) -> list[tuple[str, dict[str, Any]]]:
    events: list[tuple[str, dict[str, Any]]] = []
    event_name = ""
    for line in raw.splitlines():
        if line.startswith("event:"):
            event_name = line.split(":", 1)[1].strip()
        elif line.startswith("data:") and event_name:
            payload = json.loads(line.split(":", 1)[1].strip())
            events.append((event_name, payload))
            event_name = ""
    return events


def test_health_and_cors() -> None:
    client = TestClient(main.app)
    res = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}
    assert res.headers.get("access-control-allow-origin") == "http://localhost:3000"

    bad_origin = client.get("/health", headers={"Origin": "http://evil.example.com"})
    assert bad_origin.headers.get("access-control-allow-origin") is None


def test_schedule_and_glossary_endpoints(monkeypatch: Any) -> None:
    _isolate_storage(monkeypatch)
    client = TestClient(main.app)
    sched = client.get("/api/schedule")
    assert sched.status_code == 200
    courses = sched.json()["courses"]
    assert any(c["name"] == "LangChain" and c["timing"] == "Sat, 3-6 PM" for c in courses)

    gloss = client.get("/api/glossary")
    assert gloss.status_code == 200
    terms = gloss.json()["terms"]
    assert any(t["term"] == "RAG" for t in terms)


def test_tools_direct_and_error_handling(monkeypatch: Any) -> None:
    _isolate_storage(monkeypatch)
    assert "Sat, 3-6 PM" in course_schedule.invoke({"course_name": "LangChain"})
    assert define_term.invoke({"term": "UnknownTermXYZ"}) == "Not in glossary"
    assert "7.5" in study_hours.invoke({"topics": 5, "hours_per_topic": 1.5})
    err = study_hours.invoke({"topics": -2, "hours_per_topic": 1.0})
    assert isinstance(err, str) and "greater than 0" in err


def test_acceptance_criteria_1_to_5(monkeypatch: Any) -> None:
    _isolate_storage(monkeypatch)
    fake_agent = create_agent(
        model=ScriptedToolChatModel(),
        tools=[course_schedule, define_term, study_hours],
        checkpointer=InMemorySaver(),
    )

    class FakePlanner:
        async def ainvoke(self, _payload: dict[str, Any]) -> dict[str, Any]:
            return {
                "structured_response": StudyPlan(
                    topics=["Python", "LangChain"],
                    hours_per_topic=2.0,
                    total_hours=4.0,
                    tip="Practice building one small tool every day.",
                )
            }

    monkeypatch.setattr(main, "get_chat_agent", lambda: fake_agent)
    monkeypatch.setattr(main, "get_planner_agent", lambda: FakePlanner())

    client = TestClient(main.app)

    # AC1: LangChain class timing via course_schedule tool
    r1 = client.post(
        "/api/chat/stream",
        json={"thread_id": "t1", "message": "When is the LangChain class?"},
    )
    assert r1.status_code == 200
    e1 = _parse_sse(r1.text)
    assert any(name == "tool_call" and data["name"] == "course_schedule" for name, data in e1)
    tokens1 = "".join(data["text"] for name, data in e1 if name == "token")
    assert "Sat, 3-6 PM" in tokens1
    assert e1[-1][0] == "done"

    # AC2: Memory across turns in same thread_id
    r2a = client.post("/api/chat/stream", json={"thread_id": "t-mem", "message": "I'm Ali"})
    assert r2a.status_code == 200
    r2b = client.post(
        "/api/chat/stream", json={"thread_id": "t-mem", "message": "What's my name?"}
    )
    tokens2b = "".join(data["text"] for name, data in _parse_sse(r2b.text) if name == "token")
    assert "Ali" in tokens2b

    # AC5: New thread_id has fresh memory
    r5 = client.post(
        "/api/chat/stream", json={"thread_id": "t-fresh", "message": "What's my name?"}
    )
    tokens5 = "".join(data["text"] for name, data in _parse_sse(r5.text) if name == "token")
    assert "Ali" not in tokens5

    # AC3: study_hours tool calculation
    r3 = client.post(
        "/api/chat/stream",
        json={"thread_id": "t-hours", "message": "5 topics, 1.5 hours each"},
    )
    e3 = _parse_sse(r3.text)
    assert any(name == "tool_call" and data["name"] == "study_hours" for name, data in e3)
    tokens3 = "".join(data["text"] for name, data in e3 if name == "token")
    assert "7.5" in tokens3

    # AC4: /api/plan returns valid StudyPlan
    r4 = client.post("/api/plan", json={"request": "2 topics, 2 hours each"})
    assert r4.status_code == 200
    plan = StudyPlan.model_validate(r4.json())
    assert plan.total_hours == 4.0


def test_get_model_name_provider_resolution(monkeypatch: Any) -> None:
    import agents

    monkeypatch.delenv("MODEL_PROVIDER", raising=False)
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.setenv("GROQ_API_KEY", "dummy")
    assert agents.get_model_name("openai/gpt-oss-120b") == "groq:openai/gpt-oss-120b"
    assert agents.get_model_name("groq:openai/gpt-oss-20b") == "groq:openai/gpt-oss-20b"

    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.setenv("MODEL_PROVIDER", "groq")
    assert agents.get_model_name("openai/gpt-oss-120b") == "groq:openai/gpt-oss-120b"
