"""Minimal agent contract shared by the platform's LLM agents (PRD bonus 21.1)."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Generic, TypeVar

TInput = TypeVar("TInput")
TOutput = TypeVar("TOutput")


class Agent(ABC, Generic[TInput, TOutput]):
    """Every agent exposes the same `run(input) -> output` interface."""

    name: str = "agent"

    @abstractmethod
    def run(self, payload: TInput) -> TOutput:  # pragma: no cover - interface
        ...
