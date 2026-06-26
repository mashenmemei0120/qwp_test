# -*- coding: utf-8 -*-
from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Request

from .manager import TaskManager
from .models import TaskRunResult, TaskSpec

router = APIRouter(prefix="/tasks", tags=["tasks"])


async def get_task_manager(request: Request) -> TaskManager:
    """Get task manager for the active agent."""
    from ..agent_context import get_agent_for_request

    workspace = await get_agent_for_request(request)
    if workspace.task_manager is None:
        raise HTTPException(
            status_code=500,
            detail="TaskManager not initialized",
        )
    return workspace.task_manager


@router.get("", response_model=list[TaskSpec])
async def list_tasks(mgr: TaskManager = Depends(get_task_manager)):
    return await mgr.list_tasks()


@router.get("/{task_id}", response_model=TaskSpec)
async def get_task(
    task_id: str,
    mgr: TaskManager = Depends(get_task_manager),
):
    task = await mgr.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="task not found")
    return task


@router.post("", response_model=TaskSpec)
async def create_task(
    spec: TaskSpec,
    mgr: TaskManager = Depends(get_task_manager),
):
    if spec.id is None:
        spec.id = str(uuid.uuid4())
    try:
        created = await mgr.create_task(spec)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e)) from e
    return created


@router.put("/{task_id}", response_model=TaskSpec)
async def update_task(
    task_id: str,
    spec: TaskSpec,
    mgr: TaskManager = Depends(get_task_manager),
):
    if spec.id is None:
        spec.id = task_id
    elif spec.id != task_id:
        raise HTTPException(status_code=400, detail="task_id mismatch")
    try:
        updated = await mgr.update_task(task_id, spec)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e)) from e
    if updated is None:
        raise HTTPException(status_code=404, detail="task not found")
    return updated


@router.delete("/{task_id}")
async def delete_task(
    task_id: str,
    mgr: TaskManager = Depends(get_task_manager),
):
    ok = await mgr.delete_task(task_id)
    if not ok:
        raise HTTPException(status_code=404, detail="task not found")
    return {"deleted": True}


@router.post("/{task_id}/state", response_model=dict)
async def set_task_state(
    task_id: str,
    body: dict,
    mgr: TaskManager = Depends(get_task_manager),
):
    """Set task state. Body: {"state": 0|1|2|3, "force": true|false}"""
    from .models import TaskState
    new_state = TaskState(body.get("state", 0))
    force = body.get("force", False)
    result = await mgr.set_state(task_id, new_state, force=force)
    if result is None:
        raise HTTPException(status_code=404, detail="task not found or state change rejected")
    return {"task_id": task_id, "state": int(result.current_state), "is_terminal": result.current_state.is_terminal()}


@router.post("/{task_id}/stop")
async def stop_task(
    task_id: str,
    mgr: TaskManager = Depends(get_task_manager),
):
    ok = await mgr.stop_task(task_id)
    if not ok:
        raise HTTPException(status_code=404, detail="task not found or already terminal")
    return {"stopped": True}


@router.get("/{task_id}/state")
async def get_task_state(
    task_id: str,
    mgr: TaskManager = Depends(get_task_manager),
):
    task = await mgr.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="task not found")
    return {
        "task_id": task_id,
        "state": int(task.current_state),
        "is_terminal": task.current_state.is_terminal(),
        "last_state_change_at": task.last_state_change_at,
        "current_session_id": task.current_session_id,
    }


@router.post("/{task_id}/run", response_model=TaskRunResult)
async def run_task(
    task_id: str,
    mgr: TaskManager = Depends(get_task_manager),
):
    try:
        result = await mgr.run_task(task_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e
    if result is None:
        raise HTTPException(status_code=404, detail="task not found")
    return TaskRunResult(**result)
