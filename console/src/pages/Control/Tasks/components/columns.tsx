import { Button, Dropdown } from "@agentscope-ai/design";
import type { ColumnsType } from "antd/es/table";
import type { MenuProps } from "antd";
import type { TaskSpec } from "../../../../api/types";
import { MoreOutlined } from "@ant-design/icons";
import type { TFunction } from "i18next";
import styles from "../index.module.less";

interface ColumnHandlers {
  onRun?: (task: TaskSpec) => void;
  onEdit: (task: TaskSpec) => void;
  onDelete: (taskId: string) => void;
  t: TFunction;
}

export const createColumns = (
  handlers: ColumnHandlers,
): ColumnsType<TaskSpec> => {
  return [
    {
      title: handlers.t("tasks.name"),
      dataIndex: "name",
      key: "name",
      width: 300,
      fixed: "left",
      render: (name: string, record: TaskSpec) =>
        handlers.onRun ? (
          <Button
            type="link"
            size="small"
            className={styles.taskNameBtn}
            onClick={() => handlers.onRun!(record)}
          >
            {name}
          </Button>
        ) : (
          <span className={styles.tableText}>{name}</span>
        ),
    },
    {
      title: handlers.t("tasks.description"),
      dataIndex: "description",
      key: "description",
      width: 250,
      ellipsis: true,
      render: (desc: string) => {
        if (!desc) return "-";
        return <span className={styles.tableText}>{desc}</span>;
      },
    },
    {
      title: handlers.t("tasks.state"),
      dataIndex: "current_state",
      key: "state",
      width: 100,
      render: (state: number | undefined) => {
        const m: Record<number, { label: string; color: string }> = {
          0: { label: handlers.t("tasks.stateSuccess"), color: "#52c41a" },
          1: { label: handlers.t("tasks.stateRunning"), color: "#1677ff" },
          2: { label: handlers.t("tasks.stateFailed"), color: "#ff4d4f" },
          3: { label: handlers.t("tasks.stateCancelled"), color: "#faad14" },
        };
        const info = m[state ?? 0];
        return <span style={{ color: info.color, fontSize: 12 }}>● {info.label}</span>;
      },
    },
    {
      title: handlers.t("tasks.action"),
      key: "action",
      width: 240,
      fixed: "right",
      render: (_: unknown, record: TaskSpec) => {
        const menuItems: MenuProps["items"] = [
          {
            key: "edit",
            label: handlers.t("tasks.edit"),
            onClick: () => handlers.onEdit(record),
          },
          {
            key: "delete",
            label: handlers.t("tasks.delete"),
            danger: true,
            onClick: () => handlers.onDelete(record.id),
          },
        ];

        return (
          <div className={styles.actionColumn}>
            <Dropdown menu={{ items: menuItems }} placement="bottomRight">
              <Button type="text" size="small" icon={<MoreOutlined />} />
            </Dropdown>
          </div>
        );
      },
    },
  ];
};
