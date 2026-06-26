export interface TaskDispatchTarget {
  user_id: string;
  session_id: string;
}

export interface TaskDispatchSpec {
  type: "channel";
  channel?: string;
  target: TaskDispatchTarget;
  mode?: "stream" | "final";
  meta?: Record<string, unknown>;
}

export interface TaskRequest {
  input?: unknown;
  session_id?: string | null;
  user_id?: string | null;
  [key: string]: unknown;
}

export type TaskType = "text" | "agent";

/** 任务状态: 1-执行中 0-成功 2-失败 3-中断 */
export type TaskStateValue = 0 | 1 | 2 | 3;

export const TASK_STATE_MAP: Record<number, { label: string; color: string }> = {
  0: { label: "成功", color: "#52c41a" },
  1: { label: "执行中", color: "#1677ff" },
  2: { label: "失败", color: "#ff4d4f" },
  3: { label: "已中断", color: "#faad14" },
};

export interface TaskSpec {
  id: string;
  name: string;
  description?: string;
  task_type: TaskType;
  text?: string;
  request?: TaskRequest;
  dispatch?: TaskDispatchSpec;
  save_result_to_inbox?: boolean;
  created_at?: string;
  updated_at?: string;
  current_state?: TaskStateValue;
  last_state_change_at?: string;
  current_session_id?: string;
}

export interface TaskRunResult {
  started: boolean;
  session_id: string;
  channel: string;
  user_id: string;
}
