import { useState } from "react";
import { Button, Card, Form, Modal, Table } from "@agentscope-ai/design";
import type { TaskSpec } from "../../../api/types";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/PageHeader";
import { createColumns, useTasks } from "../Tasks/components";
import styles from "./index.module.less";

function TaskManagerPage() {
  const { t } = useTranslation();
  const {
    tasks,
    loading,
    createTask,
    updateTask,
    deleteTask,
  } = useTasks();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskSpec | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<TaskSpec>();

  const handleCreate = () => {
    setEditingTask(null);
    form.resetFields();
    form.setFieldsValue({
      task_type: "text",
      dispatch: {
        type: "channel",
        channel: "console",
        target: { user_id: "", session_id: "" },
        mode: "stream",
      },
      save_result_to_inbox: true,
    });
    setDrawerOpen(true);
  };

  const handleEdit = (task: TaskSpec) => {
    setEditingTask(task);
    const formValues: any = {
      ...task,
    };
    if (task.request) {
      formValues.request = {
        ...task.request,
        input: JSON.stringify(task.request.input, null, 2),
      };
    }
    form.setFieldsValue(formValues);
    setDrawerOpen(true);
  };

  const handleDelete = (taskId: string) => {
    Modal.confirm({
      title: t("tasks.confirmDelete"),
      content: t("tasks.deleteConfirm"),
      okText: t("tasks.deleteText"),
      okType: "primary",
      cancelText: t("tasks.cancelText"),
      onOk: async () => {
        await deleteTask(taskId);
      },
    });
  };

  const handleDrawerClose = () => {
    setDrawerOpen(false);
    setEditingTask(null);
  };

  const handleSubmit = async (values: any) => {
    let processedValues = { ...values };

    // Fill default dispatch values
    if (!processedValues.dispatch) {
      processedValues.dispatch = {};
    }
    processedValues.dispatch.type = "channel";
    processedValues.dispatch.channel = "console";
    processedValues.dispatch.mode = "stream";
    processedValues.dispatch.target = {
      user_id: "",
      session_id: "",
    };

    // Parse request input JSON for agent tasks
    if (
      processedValues.task_type === "agent" &&
      processedValues.request?.input &&
      typeof processedValues.request.input === "string"
    ) {
      try {
        processedValues.request.input = JSON.parse(
          processedValues.request.input,
        );
      } catch (error) {
        console.error("Failed to parse request.input JSON:", error);
      }
    }

    if (processedValues.task_type === "text") {
      delete processedValues.request;
    }

    let success = false;
    setSaving(true);
    try {
      if (editingTask) {
        success = await updateTask(editingTask.id, processedValues);
      } else {
        success = await createTask(processedValues);
      }
    } finally {
      setSaving(false);
    }
    if (success) {
      setDrawerOpen(false);
    }
  };

  const columns = createColumns({
    onEdit: handleEdit,
    onDelete: handleDelete,
    t,
  });

  return (
    <div className={styles.taskManagerPage}>
      <PageHeader
        items={[{ title: t("nav.control") }, { title: t("nav.taskManager") }]}
        extra={
          <div className={styles.headerActions}>
            <Button type="primary" onClick={handleCreate}>
              + {t("tasks.createTask")}
            </Button>
          </div>
        }
      />

      <Card className={styles.tableCard} bodyStyle={{ padding: 0 }}>
        <Table
          columns={columns}
          dataSource={tasks}
          loading={loading}
          rowKey="id"
          scroll={{ x: 1200 }}
          pagination={{
            pageSize: 10,
            showSizeChanger: false,
          }}
        />
      </Card>

      {/* Task Drawer */}
      <Modal
        title={editingTask ? t("tasks.editTask") : t("tasks.createTask")}
        open={drawerOpen}
        onCancel={handleDrawerClose}
        footer={null}
        width={640}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            task_type: "text",
            dispatch: {
              type: "channel",
              channel: "console",
              target: { user_id: "", session_id: "" },
              mode: "stream",
            },
            save_result_to_inbox: true,
          }}
        >
          <Form.Item
            label={t("tasks.name")}
            name="name"
            rules={[{ required: true, message: t("tasks.nameRequired") }]}
          >
            <input className={styles.formInput} />
          </Form.Item>

          <Form.Item label={t("tasks.description")} name="description">
            <textarea
              className={styles.formTextarea}
              rows={2}
              placeholder={t("tasks.descriptionPlaceholder")}
            />
          </Form.Item>

          <Form.Item
            label={t("tasks.taskType")}
            name="task_type"
            rules={[{ required: true }]}
          >
            <select className={styles.formSelect}>
              <option value="text">{t("tasks.typeText")}</option>
              <option value="agent">{t("tasks.typeAgent")}</option>
            </select>
          </Form.Item>

          <Form.Item
            noStyle
            shouldUpdate={(prev, cur) => prev.task_type !== cur.task_type}
          >
            {({ getFieldValue }) => {
              const taskType = getFieldValue("task_type");
              if (taskType === "text") {
                return (
                  <Form.Item
                    label={t("tasks.text")}
                    name="text"
                    rules={[
                      { required: true, message: t("tasks.textRequired") },
                    ]}
                  >
                    <textarea
                      className={styles.formTextarea}
                      rows={4}
                      placeholder={t("tasks.textPlaceholder")}
                    />
                  </Form.Item>
                );
              }
              return (
                <Form.Item
                  label={t("tasks.requestInput")}
                  name={["request", "input"]}
                >
                  <textarea
                    className={styles.formTextarea}
                    rows={6}
                    placeholder={t("tasks.requestInputPlaceholder")}
                  />
                </Form.Item>
              );
            }}
          </Form.Item>

          <div className={styles.formActions}>
            <Button onClick={handleDrawerClose}>
              {t("tasks.cancelText")}
            </Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              {editingTask ? t("tasks.save") : t("tasks.create")}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}

export default TaskManagerPage;
