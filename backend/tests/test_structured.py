"""Tests for generate_structured fallback chain, JSON repair, and error handling."""

import sys
from pathlib import Path
from typing import Any

import pytest
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from pydantic import BaseModel

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from core.structured import (  # noqa: E402
    StructuredGenerationError,
    generate_structured,
)


class SampleSchema(BaseModel):
    title: str
    count: int


class ScriptedStructuredLLM(BaseChatModel):
    """Mock LLM simulating provider failures, fenced JSON, trailing commas, and valid JSON."""

    mode: str

    @property
    def _llm_type(self) -> str:
        return "scripted-structured"

    def with_structured_output(self, schema: Any, method: str = "json_schema", **kwargs: Any) -> Any:
        mode = self.mode

        class _FailWrapper:
            async def ainvoke(self, _msgs: Any) -> Any:
                if mode == "native_ok" and method == "json_schema":
                    return schema(title="Native", count=3)
                raise ValueError("Error code: 400 - json_validate_failed")

        return _FailWrapper()

    def _generate(
        self,
        messages: list[BaseMessage],
        stop: list[str] | None = None,
        run_manager: Any = None,
        **kwargs: Any,
    ) -> ChatResult:
        if self.mode == "empty":
            text = ""
        elif self.mode == "fenced_trailing_comma":
            text = 'Here is the JSON:\n```json\n{"title": "Fenced", "count": 5,}\n```'
        elif self.mode == "truncated":
            text = '{"title": "Cut off", "count":'
        elif self.mode == "wrong_schema":
            text = '{"wrong_field": true}'
        else:
            text = '{"title": "Valid", "count": 2}'
        return ChatResult(generations=[ChatGeneration(message=AIMessage(content=text))])


@pytest.mark.anyio
async def test_structured_fenced_json_and_trailing_comma() -> None:
    res = await generate_structured(
        SampleSchema,
        "Generate sample",
        llm=ScriptedStructuredLLM(mode="fenced_trailing_comma"),
    )
    assert res.title == "Fenced"
    assert res.count == 5


@pytest.mark.anyio
async def test_structured_valid_plain_json() -> None:
    res = await generate_structured(
        SampleSchema,
        "Generate sample",
        llm=ScriptedStructuredLLM(mode="valid"),
    )
    assert res.title == "Valid"
    assert res.count == 2


@pytest.mark.anyio
@pytest.mark.parametrize("bad_mode", ["empty", "truncated", "wrong_schema"])
async def test_structured_failures_raise_clean_error(bad_mode: str) -> None:
    with pytest.raises(StructuredGenerationError):
        await generate_structured(
            SampleSchema,
            "Generate sample",
            llm=ScriptedStructuredLLM(mode=bad_mode),
        )
