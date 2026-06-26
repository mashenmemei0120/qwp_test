import { useState, useEffect } from "react";
import api from "../../../api";
import type { TaskSpec } from "../../../api/types";

export function useTasks() {
  const [tasks, setTasks] = useState<TaskSpec[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await api.listTasks();
      setTasks(data || []);
    } catch (error) {
      console.error("Failed to load tasks", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      await fetchTasks();
    };

    if (mounted) {
      load();
    }

    return () => {
      mounted = false;
    };
  }, []);

  const createTask = async (values: Partial<TaskSpec>) => {
    try {
      const created = await api.createTask(values);
      setTasks((prev) => [created as TaskSpec, ...prev]);
      return true;
    } catch (error) {
      console.error("Failed to create task", error);
      return false;
    }
  };

  const updateTask = async (taskId: string, values: Partial<TaskSpec>) => {
    const original = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, ...values } : t)),
    );

    try {
      const updated = await api.updateTask(taskId, values);
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? (updated as TaskSpec) : t)),
      );
      return true;
    } catch (error) {
      console.error("Failed to update task", error);
      if (original) {
        setTasks((prev) => prev.map((t) => (t.id === taskId ? original : t)));
      }
      return false;
    }
  };

  const deleteTask = async (taskId: string) => {
    const original = tasks.find((t) => t.id === taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      await api.deleteTask(taskId);
      return true;
    } catch (error) {
      console.error("Failed to delete task", error);
      if (original) {
        setTasks((prev) => [...prev, original]);
      }
      return false;
    }
  };

  const runTask = async (taskId: string): Promise<string | null> => {
    try {
      const result = await api.runTask(taskId);
      return result.session_id;
    } catch (error) {
      console.error("Failed to run task", error);
      return null;
    }
  };

  const completeTask = async (taskId: string): Promise<boolean> => {
    try {
      await api.setTaskState(taskId, 0, true);
      return true;
    } catch (error) {
      console.error("Failed to complete task", error);
      return false;
    }
  };

  const stopTask = async (taskId: string): Promise<boolean> => {
    try {
      await api.stopTask(taskId);
      return true;
    } catch (error) {
      console.error("Failed to stop task", error);
      return false;
    }
  };

  return {
    tasks,
    loading,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    runTask,
    completeTask,
    stopTask,
  };
}
