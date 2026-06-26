import { useState, useEffect, useRef } from "react";
import type { TaskSpec } from "../../../api/types";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/PageHeader";
import { useTasks } from "./components";
import styles from "./index.module.less";

function TasksPage() {
  const { t } = useTranslation();
  const { tasks, loading, runTask, stopTask, completeTask } = useTasks();
  const [activeTask, setActiveTask] = useState<TaskSpec | null>(null);
  const [chatSessionId, setChatSessionId] = useState<string | null>(null);
  const [webviewUrl, setWebviewUrl] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const activeTaskRef = useRef<string | null>(null);

  // Listen for page-open requests from the chat iframe
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      // Handle page-open requests from chat iframe
      if (event.data?.type === "open_page" && event.data?.url) {
        const url = event.data.url;
        // file:// URLs cannot be loaded in iframe (browser security),
        // open them directly in a new tab
        if (url.startsWith("file://")) {
          window.open(url, "_blank");
        } else {
          setWebviewUrl(url);
        }
      }
      // Handle stop requests from chat iframe (stop button clicked)
      if (event.data?.type === "task_stop" && activeTaskRef.current) {
        stopTask(activeTaskRef.current);
      }
      // Handle success signal from chat iframe (task completed)
      if (event.data?.type === "task_success" && activeTaskRef.current) {
        completeTask(activeTaskRef.current);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  const handleRun = async (task: TaskSpec) => {
    setActiveTask(task);
    activeTaskRef.current = task.id;
    setWebviewUrl(null);

    // 非终态（RUNNING）→ 复用已有会话；终态 → 创建新会话
    const isTerminal = task.current_state !== undefined && task.current_state !== 1;
    if (isTerminal || !task.current_session_id) {
      const sessionId = await runTask(task.id);
      if (sessionId) setChatSessionId(sessionId);
    } else {
      setChatSessionId(task.current_session_id);
    }
  };

  return (
    <div className={styles.tasksPage}>
      <PageHeader
        items={[{ title: t("nav.tasks") }]}
      />
      <div className={styles.splitLayout}>
        {/* Left panel — task list */}
        <div className={styles.leftPanel}>
          <div className={styles.taskList}>
            {tasks.map((task) => (
              <div
                key={task.id}
                className={`${styles.taskListItem} ${
                  activeTask?.id === task.id ? styles.taskListItemActive : ""
                }`}
                onClick={() => handleRun(task)}
              >
                <div className={styles.taskListItemName}>{task.name}</div>
                {task.description && (
                  <div className={styles.taskListItemDesc}>{task.description}</div>
                )}
              </div>
            ))}
            {!loading && tasks.length === 0 && (
              <div className={styles.taskListEmpty}>{t("tasks.noTasks")}</div>
            )}
          </div>
        </div>

        {/* Right panel — chat + webview */}
        <div className={styles.rightArea}>
          {activeTask && chatSessionId ? (
            <>
              <div className={styles.chatPanel}>
                <iframe
                  ref={iframeRef}
                  className={styles.chatIframe}
                  src={`/chat/${encodeURIComponent(chatSessionId)}?embed=1`}
                  title="task-chat"
                />
              </div>
              <div className={styles.webviewPanel}>
                <div className={styles.webviewHeader}>
                  <span className={styles.webviewTitle}>
                    {webviewUrl ? (() => { try { return new URL(webviewUrl).hostname; } catch { return webviewUrl; } })() : t("tasks.webviewPlaceholder")}
                  </span>
                  <div className={styles.webviewActions}>
                    {webviewUrl && (
                      <button
                        className={styles.webviewActionBtn}
                        title="在浏览器中打开"
                        onClick={(e) => { e.stopPropagation(); window.open(webviewUrl, "_blank"); }}
                      >
                        ⊞
                      </button>
                    )}
                    {chatSessionId && (
                      <button
                        className={styles.webviewActionBtn}
                        title="关闭网页视图"
                        onClick={(e) => { e.stopPropagation(); setWebviewUrl(null); }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
                {webviewUrl ? (
                  <iframe
                    className={styles.webviewIframe}
                    src={webviewUrl}
                    title="webview"
                    sandbox="allow-scripts allow-same-origin allow-forms"
                  />
                ) : (
                  <div className={styles.webviewEmpty}>
                    <div className={styles.webviewEmptyIcon}>🌐</div>
                    <div className={styles.webviewEmptyText}>{t("tasks.webviewEmptyHint")}</div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className={styles.chatPlaceholder}>
              <div className={styles.chatPlaceholderIcon}>💬</div>
              <div className={styles.chatPlaceholderText}>
                {t("tasks.selectTaskHint")}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default TasksPage;
