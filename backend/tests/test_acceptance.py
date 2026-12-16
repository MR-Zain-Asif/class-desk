"""Acceptance tests 1-5 for stateless Student Helper AI backend."""

import json
import logging
import sys
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from langchain.agents import create_agent
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatResult

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import main  # noqa: E402
from core.context import RuntimeContext  # noqa: E402
from core.structured import QuizBatchFlat, QuizQuestionFlat  # noqa: E402
from routers import study as study_router  # noqa: E402
from services import notes_ai  # noqa: E402
from tools import ALL_CHAT_TOOLS  # noqa: E402


class AcceptanceChatLLM(BaseChatModel):
    """Deterministic tool-calling LLM for testing stateless context & client_actions."""

    @property
    def _llm_type(self) -> str:
        return "acceptance-chat"

    def bind_tools(self, tools: Any, **kwargs: Any) -> "AcceptanceChatLLM":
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
            # Summarize tool output cleanly
            all_tool_outputs = " | ".join(
                str(m.content) for m in messages if m.type == "tool"
            )
            return ChatResult(
                generations=[ChatGeneration(message=AIMessage(content=all_tool_outputs))]
            )

        text = str(last.content).lower()
        if "which task did i finish" in text:
            return ChatResult(
                generations=[
                    ChatGeneration(
                        message=AIMessage(
                            content="",
                            tool_calls=[
                                {
                                    "id": "tc1",
                                    "name": "get_tasks",
                                    "args": {"filter": "done"},
                                },
                                {
                                    "id": "tc2",
                                    "name": "get_quiz_results",
                                    "args": {"topic": "Python"},
                                },
                            ],
                        )
                    )
                ]
            )
        if "remind me to revise agents tomorrow" in text:
            return ChatResult(
                generations=[
                    ChatGeneration(
                        message=AIMessage(
                            content="",
                            tool_calls=[
                                {
                                    "id": "tc_add",
                                    "name": "add_task",
                                    "args": {
                                        "title": "Revise agents",
                                        "due": "tomorrow",
                                        "priority": "medium",
                                    },
                                }
                            ],
                        )
                    )
                ]
            )
        return ChatResult(
            generations=[
                ChatGeneration(message=AIMessage(content="I don't have that recorded."))
            ]
        )


def _parse_sse(raw: str) -> list[tuple[str, dict[str, Any]]]:
    events: list[tuple[str, dict[str, Any]]] = []
    event_name = ""
    for line in raw.splitlines():
        if line.startswith("event:"):
            event_name = line.split(":", 1)[1].strip()
        elif line.startswith("data:") and event_name:
            events.append((event_name, json.loads(line.split(":", 1)[1].strip())))
            event_name = ""
    return events


def test_acceptance_1_2_and_4_no_content_in_logs(
    monkeypatch: Any, caplog: pytest.LogCaptureFixture
) -> None:
    from agents import build_chat_system_prompt
    from routers import chat as chat_router

    def _fake_agent(student_context=None, language="English", mode="default", model_name=None):
        return create_agent(
            model=AcceptanceChatLLM(),
            tools=ALL_CHAT_TOOLS,
            system_prompt=build_chat_system_prompt(student_context, language, mode),
            context_schema=RuntimeContext,
        )

    monkeypatch.setattr(chat_router, "create_stateless_chat_agent", _fake_agent)
    client = TestClient(main.app)

    ctx_payload = {
        "today": {"date": "2026-12-16", "timezone": "UTC"},
        "tasks": {
            "completed_recent": [
                {"title": "Finish RAG notes", "completedAt": "2026-12-14"}
            ]
        },
        "quizzes": {
            "attempts": [
                {
                    "topic": "Python Basics",
                    "score": 7,
                    "total": 10,
                    "finishedAt": "2026-12-12",
                }
            ]
        },
    }

    with caplog.at_level(logging.INFO, logger="student_helper.access"):
        # AC1a: task + quiz score with dates
        r1 = client.post(
            "/api/chat/stream",
            json={
                "thread_id": "t1",
                "message": "which task did I finish and how much did I score in the Python quiz?",
                "student_context": ctx_payload,
            },
        )
        assert r1.status_code == 200
        tokens1 = "".join(d["text"] for e, d in _parse_sse(r1.text) if e == "token")
        assert "Finish RAG notes" in tokens1
        assert "2026-12-14" in tokens1
        assert "7/10" in tokens1
        assert "2026-12-12" in tokens1

        # AC1b: absent record
        r1b = client.post(
            "/api/chat/stream",
            json={
                "thread_id": "t1",
                "message": "What was my Biology lab grade?",
                "student_context": ctx_payload,
            },
        )
        tokens1b = "".join(d["text"] for e, d in _parse_sse(r1b.text) if e == "token")
        assert "I don't have that recorded" in tokens1b

        # AC2: client_action add_task
        r2 = client.post(
            "/api/chat/stream",
            json={
                "thread_id": "t2",
                "message": "Remind me to revise agents tomorrow",
                "student_context": ctx_payload,
            },
        )
        events2 = _parse_sse(r2.text)
        actions = [d for e, d in events2 if e == "client_action"]
        assert any(
            a["type"] == "add_task" and a["payload"]["title"] == "Revise agents"
            for a in actions
        )

    # AC4: verify logs contain zero student content
    log_blob = "\n".join(caplog.messages)
    assert "Finish RAG notes" not in log_blob
    assert "Revise agents" not in log_blob
    assert "Biology lab" not in log_blob


def test_acceptance_3_50_consecutive_quizzes_zero_raw_400(monkeypatch: Any) -> None:
    async def _fake_batched(topic_or_source, count, difficulty="Beginner", language="English", **kwargs):
        return QuizBatchFlat(
            topic=topic_or_source,
            questions=[
                QuizQuestionFlat(
                    question=f"Q{i} on {topic_or_source}?",
                    options=["A", "B", "C", "D"],
                    answer_index=0,
                    explanation="A is correct.",
                    topic_tag="core",
                )
                for i in range(count)
            ],
        )

    monkeypatch.setattr(study_router, "generate_quiz_batched", _fake_batched)
    client = TestClient(main.app)

    for i in range(50):
        cnt = [5, 10, 15][i % 3]
        res = client.post("/api/quiz", json={"topic": "LangChain", "count": cnt})
        assert res.status_code in (200, 502)
        assert res.status_code != 400
        if res.status_code == 200:
            assert len(res.json()["questions"]) == cnt


@pytest.mark.anyio
async def test_acceptance_5_40_page_note_map_reduce_roman_urdu(monkeypatch: Any) -> None:
    calls: list[str] = []

    async def _fake_gen(schema, prompt, **kwargs):
        calls.append(prompt)
        return schema(summary=["LangChain v1 mein create_agent use hota hai."])

    monkeypatch.setattr(notes_ai, "generate_structured", _fake_gen)
    long_40_page_note = ("LangChain agents use tools and stateless context.\n" * 1600)
    res = await notes_ai.summarize_notes_map_reduce(
        long_40_page_note, mode="bullets", language="Roman Urdu"
    )
    assert len(calls) > 2  # Map-reduce ran multiple chunk calls + reduce call
    assert "create_agent" in res.summary[0]
