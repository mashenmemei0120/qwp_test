# -*- coding: utf-8 -*-
from __future__ import annotations

import asyncio
import json
import logging
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Optional

from .models import TaskRequest, TaskSpec, TaskState

logger = logging.getLogger(__name__)

TASKS_DIR = "tasks"
STOP_EVENT_TIMEOUT = 3600  # 3600秒无反馈视为超时中断


class TaskManager:
    """Manages one-shot task definitions stored as JSON files."""

    def __init__(
        self,
        *,
        data_dir: str,
        runner: Any,
        channel_manager: Any = None,
        agent_id: Optional[str] = None,
    ):
        self._data_dir = os.path.join(data_dir, TASKS_DIR)
        self._runner = runner
        self._channel_manager = channel_manager
        self._agent_id = agent_id
        self._stop_events: dict[str, asyncio.Event] = {}
        os.makedirs(self._data_dir, exist_ok=True)

    # ── 状态管理 ───────────────────────────────────────────────────────────────

    async def set_state(self, task_id: str, new_state: TaskState, force: bool = False) -> Optional[TaskSpec]:
        """设置任务状态。

        Args:
            task_id: 任务 ID
            new_state: 目标状态
            force: 是否强制设置。为 True 时跳过终态检查，允许从终态变更。
        """
        task = await self.get_task(task_id)
        if task is None:
            return None

        old_state = task.current_state
        # 终态检查：如果当前已是终态且非强制模式，禁止变更
        if old_state.is_terminal() and not force:
            logger.warning(
                "Task %s is in terminal state %s, cannot change to %s (use force=True to override)",
                task_id, old_state, new_state,
            )
            return None

        now = datetime.now(timezone.utc)
        task.current_state = new_state
        task.last_state_change_at = now
        task.updated_at = now
        await self._save(task)
        logger.info("Task %s state: %s -> %s", task_id, old_state, new_state)
        return task

    async def get_state(self, task_id: str) -> Optional[TaskState]:
        """获取当前任务状态。"""
        task = await self.get_task(task_id)
        if task is None:
            return None
        return task.current_state

    async def stop_task(self, task_id: str) -> bool:
        """发起停止请求，触发 CancelledError。"""
        task = await self.get_task(task_id)
        if task is None:
            return False
        if task.current_state.is_terminal():
            return False

        event = self._stop_events.get(task_id)
        if event:
            event.set()
            await self.set_state(task_id, TaskState.CANCELLED)
            logger.info("Task %s stop event triggered", task_id)
            return True
        await self.set_state(task_id, TaskState.CANCELLED)
        return True

    # ── CRUD ──────────────────────────────────────────────────────────────────

    async def list_tasks(self) -> list[TaskSpec]:
        """List all task definitions."""
        tasks: list[TaskSpec] = []
        if not os.path.isdir(self._data_dir):
            return tasks
        for fname in sorted(os.listdir(self._data_dir)):
            if not fname.endswith(".json"):
                continue
            try:
                with open(os.path.join(self._data_dir, fname), "r") as f:
                    tasks.append(TaskSpec.model_validate(json.load(f)))
            except Exception as exc:
                logger.warning("Failed to load task %s: %s", fname, exc)
        return tasks

    async def get_task(self, task_id: str) -> Optional[TaskSpec]:
        """Get a single task by id."""
        path = self._path_for(task_id)
        if not os.path.isfile(path):
            return None
        try:
            with open(path, "r") as f:
                return TaskSpec.model_validate(json.load(f))
        except Exception as exc:
            logger.warning("Failed to load task %s: %s", task_id, exc)
            return None

    async def create_task(self, spec: TaskSpec) -> TaskSpec:
        """Create a new task definition."""
        now = datetime.now(timezone.utc)
        task_id = spec.id or str(uuid.uuid4())
        task = spec.model_copy(
            update={
                "id": task_id,
                "created_at": now,
                "updated_at": now,
                "current_state": TaskState.SUCCESS,
            },
        )
        await self._save(task)
        return task

    async def update_task(self, task_id: str, spec: TaskSpec) -> Optional[TaskSpec]:
        """Update an existing task definition (non-state fields only)."""
        existing = await self.get_task(task_id)
        if existing is None:
            return None
        now = datetime.now(timezone.utc)
        # 保留状态和会话信息
        task = spec.model_copy(
            update={
                "id": task_id,
                "created_at": existing.created_at,
                "updated_at": now,
                "current_state": existing.current_state,
                "last_state_change_at": existing.last_state_change_at,
                "current_session_id": existing.current_session_id,
            },
        )
        await self._save(task)
        return task

    async def delete_task(self, task_id: str) -> bool:
        """Delete a task definition."""
        path = self._path_for(task_id)
        if not os.path.isfile(path):
            return False
        os.remove(path)
        return True

    async def run_task(self, task_id: str) -> Optional[dict[str, Any]]:
        """Execute a task with full state lifecycle tracking.

        State transitions:
          1. 进入任务时 → RUNNING(1)
          2. 执行失败 → FAILED(2)
          3. 超时/取消 → CANCELLED(3)
          4. 全部完成 → SUCCESS(0)
        """
        task = await self.get_task(task_id)
        if task is None:
            return None

        # 检查是否处于终态
        if task.current_state.is_terminal() and task.current_state != TaskState.SUCCESS:
            logger.warning(
                "Task %s is in terminal state %s, cannot re-run",
                task_id, task.current_state,
            )
            # return None

        # 准备调度目标
        channel = task.dispatch.channel or "console"
        user_id = "console_user"
        session_id = f"task_{task_id}_{uuid.uuid4().hex[:8]}"

        # 标记 RUNNING
        await self.set_state(task_id, TaskState.RUNNING, True)
        task = await self.get_task(task_id)
        if task:
            task.current_session_id = session_id
            await self._save(task)

        # 创建停止事件
        stop_event = asyncio.Event()
        self._stop_events[task_id] = stop_event

        # 构建请求
        if task.task_type == "text":
            req_dict: dict[str, Any] = {
                "session_id": session_id,
                "user_id": user_id,
                "channel": channel,
                "input": [
                    {
                        "role": "user",
                        "type": "message",
                        "content": [
                            {
                                "type": "text",
                                "text": task.text or "",
                            },
                        ],
                    },
                ],
            }
        else:
            req = task.request or TaskRequest()
            req_dict = req.model_dump(mode="json", exclude_none=True)
            req_dict["session_id"] = session_id
            req_dict["user_id"] = user_id
            req_dict["channel"] = channel

        result = {
            "started": True,
            "session_id": session_id,
            "channel": channel,
            "user_id": user_id,
            "task_state": TaskState.RUNNING,
        }

        try:
            # Stream the query with stop-event monitoring
            async for event in self._runner.stream_query(req_dict):
                # 检查是否被要求停止
                if stop_event.is_set():
                    logger.info("Task %s cancelled via stop event", task_id)
                    await self.set_state(task_id, TaskState.CANCELLED)
                    result["task_state"] = TaskState.CANCELLED
                    return result

                # 转发事件到前端
                if self._channel_manager:
                    try:
                        await self._channel_manager.send_event(
                            channel=channel,
                            user_id=user_id,
                            session_id=session_id,
                            event=event,
                        )
                    except Exception as exc:
                        logger.warning(
                            "Failed to forward task event: %s", exc,
                        )

                # 检查事件中是否包含取消/错误信号
                if hasattr(event, "object") and event.object == "response":
                    if hasattr(event, "status"):
                        status = getattr(event, "status", "")
                        if status == "cancelled":
                            await self.set_state(task_id, TaskState.CANCELLED)
                            result["task_state"] = TaskState.CANCELLED
                            return result
                        if status == "failed":
                            await self.set_state(task_id, TaskState.FAILED)
                            result["task_state"] = TaskState.FAILED
                            return result

            # 流正常结束 → SUCCESS
            # await self.set_state(task_id, TaskState.SUCCESS)
            # result["task_state"] = TaskState.SUCCESS

        except asyncio.CancelledError:
            logger.info("Task %s received CancelledError", task_id)
            await self.set_state(task_id, TaskState.CANCELLED)
            result["task_state"] = TaskState.CANCELLED

        except Exception as exc:
            logger.error("Task %s failed: %s", task_id, exc)
            await self.set_state(task_id, TaskState.FAILED)
            result["task_state"] = TaskState.FAILED

        finally:
            self._stop_events.pop(task_id, None)

        return result

    # ── Internals ─────────────────────────────────────────────────────────────

    def _path_for(self, task_id: str) -> str:
        return os.path.join(self._data_dir, f"{task_id}.json")

    async def _save(self, task: TaskSpec) -> None:
        path = self._path_for(task.id)
        with open(path, "w") as f:
            json.dump(task.model_dump(mode="json", exclude_none=True), f, indent=2)
