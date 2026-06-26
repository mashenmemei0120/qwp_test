import { request } from "../request";
import type { TaskRunResult, TaskSpec, TaskStateValue } from "../types";

export const taskApi = {
  listTasks: () => request<TaskSpec[]>("/tasks"),

  getTask: (taskId: string) =>
    request<TaskSpec>(`/tasks/${encodeURIComponent(taskId)}`),

  createTask: (spec: Partial<TaskSpec>) =>
    request<TaskSpec>("/tasks", {
      method: "POST",
      body: JSON.stringify(spec),
    }),

  updateTask: (taskId: string, spec: Partial<TaskSpec>) =>
    request<TaskSpec>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: "PUT",
      body: JSON.stringify(spec),
    }),

  deleteTask: (taskId: string) =>
    request<void>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
    }),

  runTask: (taskId: string) =>
    request<TaskRunResult>(`/tasks/${encodeURIComponent(taskId)}/run`, {
      method: "POST",
    }),

  setTaskState: (taskId: string, state: number, force: boolean = false) =>
    request<{ task_id: string; state: number; is_terminal: boolean }>(
      `/tasks/${encodeURIComponent(taskId)}/state`, {
        method: "POST",
        body: JSON.stringify({ state, force }),
      }),

  stopTask: (taskId: string) =>
    request<void>(`/tasks/${encodeURIComponent(taskId)}/stop`, {
      method: "POST",
    }),

  getTaskState: (taskId: string) =>
    request<{
      task_id: string;
      state: TaskStateValue;
      is_terminal: boolean;
      last_state_change_at?: string;
      current_session_id?: string;
    }>(`/tasks/${encodeURIComponent(taskId)}/state`),
};
