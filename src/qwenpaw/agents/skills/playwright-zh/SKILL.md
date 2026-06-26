---
name: playwright
description: "当用户需要通过浏览器自动化完成网页操作时使用此技能。包括：自动填写表单、点击按钮、提取网页数据、截图验证、文件上传下载、多页面操作等。使用内置的 browser_use 工具（基于 Playwright）执行操作。配合右侧网页视图（webview panel），可将当前页面 URL 通过 [OPEN_PAGE:url] 发送到前端展示。适用于网页数据采集、系统操作、自动化测试等场景。"
license: Proprietary. LICENSE.txt has complete terms
metadata:
  builtin_skill_version: "1.0"
---

> **重要说明：** 此技能使用项目内置的 `browser_use` 工具（基于 Playwright）进行浏览器自动化。
> 调用方式：`browser_use(action="...", **kwargs)`

# Playwright 浏览器自动化指南

## 概述

`browser_use` 是一个基于 Playwright 的浏览器自动化工具，支持完整的浏览器操作：
- 启动/停止浏览器
- 页面导航（前进/后退/刷新）
- 元素交互（点击、输入、选择、悬停、拖拽）
- 表单填写
- 截图和页面快照
- JavaScript 执行
- 文件上传/下载
- 多标签页管理
- 对话框处理
- 网络请求监控

## 基础用法

### 启动浏览器

```json
{"action": "start", "headed": true}
```

参数说明：
- `headed`：是否显示浏览器窗口（默认 false，无头模式）
- `private_mode`：是否禁用 CDP，走 Playwright 直接管理
- `executable_path`：指定浏览器可执行文件路径
- `browser_args`：额外 Chromium 启动参数

### 打开页面

```json
{"action": "open", "url": "https://example.com"}
```

### 获取页面快照

```json
{"action": "snapshot"}
```

返回当前页面的无障碍树（aria 快照），包含所有可交互元素的 ref 编号，后续操作可引用。

### 点击元素

```json
{"action": "click", "ref": 3}
```

`ref` 编号来自 `snapshot` 返回的元素引用。

### 输入文本

```json
{"action": "type", "ref": 5, "value": "要输入的文本"}
```

### 填写表单（批量）

```json
{"action": "fill_form", "fields": {"name": "张三", "account": "123456", "rate": "3.5%", "certNo": "CD2024001"}}
```

### 截图

```json
{"action": "screenshot"}
```

返回当前页面截图，可直观查看页面状态。

### 执行 JavaScript

```json
{"action": "evaluate", "script": "document.title"}
```

### 等待元素出现

```json
{"action": "wait", "selector": ".result-class", "timeout": 5000}
```

### 多标签页

```json
{"action": "tabs"}
```

列出所有标签页，切换标签页：

```json
{"action": "open", "url": "https://example.com/page2"}
```

### 关闭浏览器

```json
{"action": "close"}
```

## 与右侧网页视图集成（一体操作模式）

右侧网页视图（webview panel）本身就是 Playwright 的操作目标，无需在外部启动独立的浏览器窗口。Playwright 的操作结果通过右侧网页视图实时展示给用户。

### 工作模式

```
[OPEN_PAGE:目标URL]         → 在右侧网页视图中打开目标页面
browser_use(action=...)     → Playwright 在后台操作同一页面
[OPEN_PAGE:目标URL]         → 将操作后的最新状态同步到右侧展示
```

**关键规则**：
- 不需要调用 `browser_use(action="start")` 启动独立浏览器 — 右侧网页视图就是浏览器
- `[OPEN_PAGE:url]` 在右侧打开页面后，Playwright 的操作**都针对该页面进行**
- 操作完成后再用 `[OPEN_PAGE:url]` 刷新右侧展示最新状态

### 操作示例

以下是在右侧网页视图中直接操作表单页面的完整流程：

```
[展示] 1. 在右侧网页视图中打开表单页面
[OPEN_PAGE:http://localhost:8080/testoutput/实物券提交.html]

[动作] 2. Playwright 获取页面结构（在后台执行）
browser_use(action="open", url="http://localhost:8080/testoutput/实物券提交.html")

[动作] 3. 获取页面快照了解表单字段位置
snapshot = browser_use(action="snapshot")

[动作] 4. 填写表单
browser_use(action="fill_form", fields={
    "name": "张三",
    "account": "6222021234567890",
    "rate": "3.5%",
    "certNo": "CD20240001"
})

[展示] 5. 刷新右侧网页视图，展示填写后的页面
[OPEN_PAGE:http://localhost:8080/testoutput/实物券提交.html]

[动作] 6. 截图验证填写结果
browser_use(action="screenshot")

[动作] 7. 点击提交按钮
browser_use(action="click", ref=5)

[动作] 8. 截图确认提交成功
browser_use(action="screenshot")
```

### 最佳实践

1. **先展示、后操作**：始终先用 `[OPEN_PAGE:url]` 在右侧打开页面，让用户看到操作目标
2. **操作后同步**：每次关键操作后用 `[OPEN_PAGE:url]` 刷新右侧视图，让用户看到最新状态
3. **用 `[OPEN_PAGE:url]` 控制在右侧显示的页面**：任何时候想切换右侧显示的内容，只需输出 `[OPEN_PAGE:url]`
4. **无需 start/close**：不需要调用 `start` 和 `close` 来启动或关闭浏览器 — 右侧网页视图始终可用

## 常用场景

### 场景一：网页表单填写

```python
# 1. 打开表单页面
browser_use(action="open", url="http://localhost:8080/form.html")
# 2. 发送到前端展示
# [OPEN_PAGE:http://localhost:8080/form.html]
# 3. 获取页面快照，了解表单结构
snapshot = browser_use(action="snapshot")
# 4. 填写表单
browser_use(action="fill_form", fields={
    "name": "张三",
    "account": "6222021234567890",
})
# 5. 点击提交按钮
browser_use(action="click", ref=5)
# 6. 截图确认结果
browser_use(action="screenshot")
```

### 场景二：数据采集

```python
# 1. 打开目标网站
browser_use(action="open", url="https://example.com/data")
# 2. 等待数据加载
browser_use(action="wait", selector=".data-table", timeout=10000)
# 3. 获取页面文本
result = browser_use(action="evaluate", script="document.body.innerText")
# 4. 截图保存
browser_use(action="screenshot")
```

### 场景三：多页面操作

```python
# 1. 打开第一个页面
browser_use(action="open", url="https://example.com/page1")
# 2. 在新标签页打开第二个页面
browser_use(action="open", url="https://example.com/page2")
# 3. 查看所有标签页
tabs = browser_use(action="tabs")
# 4. 使用 snapshot 查看当前页面
snapshot = browser_use(action="snapshot")
# 5. 操作完毕后关闭
browser_use(action="close")
```

### 场景四：文件下载

```python
# 1. 打开下载页面
browser_use(action="open", url="https://example.com/download")
# 2. 触发下载
browser_use(action="click", ref=3)
# 3. 下载的文件保存在工作目录的 downloads 子目录中
```

## 任务状态管理

通过 `[TASK_SUCCESS]` 标记可通知前端任务执行完成，状态更新为「成功」。

### 使用方式

在任务流程的最终步骤完成后，在回复中输出 `[TASK_SUCCESS]`：

```
[动作] 最后一步操作完成
browser_use(action="click", ref=5)
browser_use(action="screenshot")

[标记] 通知任务状态为成功
[TASK_SUCCESS]

[总结] 任务已全部完成，表单提交成功。
```

### 通信流程

```
Skill 回复中包含 [TASK_SUCCESS]
    │
    ▼
聊天页面 (Chat/index.tsx) 检测到标记
    │
    ▼
postMessage → { type: "task_success" }
    │
    ▼
任务页面 (Tasks/index.tsx) 接收消息
    │
    ▼
completeTask(taskId) → POST /tasks/{id}/state
    │
    ▼
TaskManager.set_state(SUCCESS) → 状态 → 0
```

## 注意事项

1. **截图 vs 快照**：`screenshot` 返回页面截图图片，`snapshot` 返回页面无障碍树（含 ref 编号）
2. **元素定位**：优先使用 `snapshot` 返回的 `ref` 编号进行交互
3. **等待时间**：操作后可能需要等待页面加载，使用 `wait` 动作或等待快照返回
4. **文件下载**：下载的文件保存在 `{workspace_dir}/downloads/` 目录
5. **对话框处理**：使用 `handle_dialog` 处理 alert/confirm/prompt 对话框
6. **网络请求**：使用 `network_requests` 监控页面网络请求
7. **安全性**：`evaluate` 和 `run_code` 可以执行任意 JavaScript，谨慎使用
8. **无头模式**：默认无头模式（不显示窗口），设置 `headed: true` 可显示浏览器窗口
