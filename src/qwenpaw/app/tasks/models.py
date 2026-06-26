# -*- coding: utf-8 -*-
from __future__ import annotations

from datetime import datetime
from enum import IntEnum
from typing import Any, Dict, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class TaskDispatchTarget(BaseModel):
    user_id: str
    session_id: str


class TaskDispatchSpec(BaseModel):
    type: Literal["channel"] = "channel"
    channel: str = "console"
    target: TaskDispatchTarget
    mode: Literal["stream", "final"] = "stream"
    meta: Dict[str, Any] = Field(default_factory=dict)


class TaskRequest(BaseModel):
    """Payload for agent-type tasks."""

    model_config = ConfigDict(extra="allow")

    input: Optional[Any] = None
    session_id: Optional[str] = None
    user_id: Optional[str] = None


TaskType = Literal["text", "agent"]


class TaskState(IntEnum):
    SUCCESS = 0
    RUNNING = 1
    FAILED = 2
    CANCELLED = 3

    def is_terminal(self) -> bool:
        return self != TaskState.RUNNING


class TaskSpec(BaseModel):
    """A one-shot task definition."""

    id: Optional[str] = None
    name: str
    description: Optional[str] = None
    task_type: TaskType = "agent"
    text: Optional[str] = None
    request: Optional[TaskRequest] = None
    dispatch: TaskDispatchSpec = Field(default_factory=TaskDispatchSpec)
    save_result_to_inbox: bool = True
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    current_state: TaskState = TaskState.SUCCESS
    last_state_change_at: Optional[datetime] = None
    current_session_id: Optional[str] = None


class TaskRunResult(BaseModel):
    """Result returned after triggering a task execution."""

    started: bool = True
    session_id: str
    channel: str = "console"
    user_id: str = ""
