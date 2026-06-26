# QwenPaw 项目中 SQLite 相关操作说明

## 概述

QwenPaw 项目中 SQLite 的使用主要集中在 **iMessage 频道**模块，用于读取 macOS 系统 Messages 应用的 `chat.db` 数据库，实现 iMessage 消息的接收和处理。另在 CLI 诊断工具中有 SQLite 版本检查。

---

## 1. iMessage 频道 — SQLite 读取

### 文件位置

```bash
src/qwenpaw/app/channels/imessage/channel.py
```

### 配置项

```python
# src/qwenpaw/config/config.py
db_path: str = "~/Library/Messages/chat.db"  # iMessage 数据库路径
```

### 核心代码

#### 1.1 连接数据库（只读模式）

```python
import sqlite3

conn = sqlite3.connect(f"file:{self.db_path}?mode=ro", uri=True)
conn.row_factory = sqlite3.Row
```

- 使用 `mode=ro`（只读模式），避免意外写入
- 设置 `row_factory = sqlite3.Row`，可通过列名访问结果（如 `row["text"]`）

#### 1.2 查询最新消息

```python
# 获取当前最大 ROWID
last_rowid = conn.execute(
    "SELECT IFNULL(MAX(ROWID),0) FROM message",
).fetchone()[0]

# 轮询查询新消息
rows = conn.execute(
    """
SELECT m.ROWID, m.text, m.is_from_me, c.ROWID as chat_rowid, h.id as sender
FROM message m
JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
JOIN chat c ON c.ROWID = cmj.chat_id
LEFT JOIN handle h ON h.ROWID = m.handle_id
WHERE m.ROWID > ?
ORDER BY m.ROWID ASC
""",
    (last_rowid,),
).fetchall()
```

#### 1.3 关键表结构

| 表名 | 说明 |
|------|------|
| `message` | 消息表，每条消息一条记录 |
| `chat` | 聊天会话表 |
| `chat_message_join` | 聊天与消息的关联表 |
| `handle` | 发送者/接收者信息表 |

#### 1.4 工作流程

```
┌─────────────────────────────────────────────────────────┐
│               iMessageChannel (独立线程)                   │
│                                                          │
│  1. 连接 chat.db (只读)                                    │
│  2. 获取当前最大 ROWID                                    │
│  3. 每 N 秒轮询一次 (poll_sec)                             │
│  4. 查询 ROWID > last_rowid 的新消息                      │
│  5. 过滤掉自己发送的消息 (is_from_me = 1)                  │
│  6. 过滤掉以 bot_prefix 开头的消息                          │
│  7. 构造 AgentRequest 并送入处理队列                        │
└─────────────────────────────────────────────────────────┘
```

---

## 2. CLI 诊断 — SQLite 版本检查

### 文件位置

```bash
src/qwenpaw/cli/doctor_checks.py
```

### 核心代码

```python
import sqlite3

# 检查 SQLite 库版本
lines.append(f"sqlite library: {sqlite3.sqlite_version}")

# 检查版本是否满足 ChromaDB 要求（>= 3.35.0）
version_ok = tuple(
    map(int, sqlite3.sqlite_version.split(".")[:3])
) >= (3, 35, 0)
```

用于诊断 ChromaDB 向量数据库的 SQLite 兼容性。

---

## 3. 安全扫描器 — SQLite 文件检查

### 文件位置

```bash
src/qwenpaw/security/skill_scanner/scanner.py
```

将 `.db`、`.sqlite`、`.sqlite3` 列为禁止包含的扩展名：

```python
".db",
".sqlite",
".sqlite3",
```

用于扫描 Skill 包中的文件，防止打包时带入数据库文件。

---

## 4. 项目中未使用 SQLite 的场景

以下模块**不使用** SQLite，易混淆：

| 模块 | 使用的数据库 |
|------|-------------|
| 记忆管理 (ADBPGMemoryManager) | PostgreSQL (ADB PG) |
| ChromaDB 集成 | SQLite (通过 ChromaDB 内部使用) |
| 任务/定时任务 | JSON 文件 |
| 应用配置 | YAML/JSON 文件 |

---

## 5. 注意事项

1. **只读模式**：iMessage 始终以 `mode=ro` 连接，不会修改 `chat.db`
2. **线程安全**：SQLite 连接在独立的工作线程中使用，不涉及跨线程共享连接
3. **轮询间隔**：通过 `poll_sec` 配置（默认几秒），避免频繁查询
4. **平台限制**：iMessage 频道仅适用于 macOS 系统
5. **权限要求**：需要 `~/Library/Messages/chat.db` 的读取权限
6. **Privileged 权限**：macOS 14+ 可能需要为终端授予「完全磁盘访问权限」
