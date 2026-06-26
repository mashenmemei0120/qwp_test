# QwenPaw 功能点文档

> **项目概述**：QwenPaw（千问个人智能体工作台）是一个 AI 个人助理系统，支持本地与云端部署，通过多频道接入、Skills 扩展、多智能体协作等能力为用户提供智能化服务。
>
> **技术栈**：Python 3.10+ / FastAPI / Vue.js (Console) / Tauri (Desktop) / AgentScope Runtime
>
> **许可证**：Apache License 2.0

---

## 目录

1. [核心架构](#1-核心架构)
2. [多频道接入](#2-多频道接入)
3. [模型提供商管理](#3-模型提供商管理)
4. [本地模型支持](#4-本地模型支持)
5. [内置 Skills 能力](#5-内置-skills-能力)
6. [自定义 Skill 系统](#6-自定义-skill-系统)
7. [插件系统](#7-插件系统)
8. [MCP 工具集成](#8-mcp-工具集成)
9. [记忆系统](#9-记忆系统)
10. [主动交互与记忆进化](#10-主动交互与记忆进化)
11. [上下文管理](#11-上下文管理)
12. [多智能体协作](#12-多智能体协作)
13. [定时任务（Cron）](#13-定时任务cron)
14. [Coding 模式](#14-coding-模式)
15. [语音能力](#15-语音能力)
16. [安全防护体系](#16-安全防护体系)
17. [Web 控制台](#17-web-控制台)
18. [桌面应用（Tauri）](#18-桌面应用tauri)
19. [备份与恢复](#19-备份与恢复)
20. [可观测性](#20-可观测性)
21. [CLI 命令行](#21-cli-命令行)
22. [ACP 协议支持](#22-acp-协议支持)

---

## 1. 核心架构

### 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                      用户接入层                               │
│  Web Console │ 钉钉 │ 飞书 │ 微信 │ Discord │ Telegram │ …   │
├─────────────────────────────────────────────────────────────┤
│                    FastAPI 应用层 (_app.py)                   │
│  ┌─────────┬──────────┬──────────┬──────────┬─────────────┐ │
│  │ Channels │  Routers │   Cron   │   MCP    │  Approval   │ │
│  └─────────┴──────────┴──────────┴──────────┴─────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                     智能体引擎层                              │
│  ┌──────────────┬────────────┬───────────┬────────────────┐ │
│  │ ReactAgent   │ Memory     │ Context   │ Skill System   │ │
│  │ (ReAct 循环)  │ Manager    │ Manager   │ (技能调度)      │ │
│  └──────────────┴────────────┴───────────┴────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                     基础设施层                                │
│  Provider Manager │ Security │ Backup │ Local Models │ Auth │
└─────────────────────────────────────────────────────────────┘
```

### 核心模块

| 模块 | 路径 | 职责 |
|------|------|------|
| **应用主入口** | `app/_app.py` | FastAPI 应用创建、生命周期管理、路由注册 |
| **智能体核心** | `agents/react_agent.py` | ReAct 循环推理引擎、工具调用编排 |
| **配置管理** | `config/` | 全局配置加载、环境变量处理、时区管理 |
| **频道管理** | `app/channels/` | 多消息渠道的接入与消息分发 |
| **模型提供者** | `providers/` | LLM 提供商抽象、OAuth、速率限制 |
| **插件系统** | `plugins/` | 插件注册、加载、校验、运行时管理 |
| **安全模块** | `security/` | 工具防护、文件守卫、技能扫描 |

---

## 2. 多频道接入

QwenPaw 支持 **19 种消息频道**，实现全域触达：

| 频道 | 模块路径 | 说明 |
|------|----------|------|
| **Web Console** | `channels/console` | 内置 Web 控制台对话 |
| **钉钉** | `channels/dingtalk` | 钉钉机器人（Stream 模式 + 卡片消息） |
| **飞书** | `channels/feishu` | 飞书机器人（流式卡片） |
| **企业微信** | `channels/wecom` | 企业微信（卡片消息） |
| **微信** | `channels/wechat` | 微信公众号/机器人 |
| **Discord** | `channels/discord_` | Discord Bot |
| **Telegram** | `channels/telegram` | Telegram Bot（流式卡片） |
| **QQ** | `channels/qq` | QQ 机器人（OneBot 协议） |
| **iMessage** | `channels/imessage` | Apple iMessage |
| **Matrix** | `channels/matrix` | Matrix 协议 |
| **Mattermost** | `channels/mattermost` | Mattermost 团队协作 |
| **MQTT** | `channels/mqtt` | MQTT IoT 消息通道 |
| **SIP 电话** | `channels/sip` | SIP 语音通话 |
| **通义小 Yi** | `channels/xiaoyi` | 通义小 Yi 渠道 |
| **腾讯元宝** | `channels/yuanbao` | 腾讯元宝渠道 |
| **语音通道** | `channels/voice` | 语音输入/输出统一接口 |

### 核心能力

- **统一消息队列** (`unified_queue_manager.py`)：所有频道的消息进入统一队列，按序处理
- **消息渲染器** (`renderer.py`)：将 AI 响应渲染为各频道适配格式（Markdown → 富文本/卡片）
- **访问控制** (`access_control.py`)：基于频道的权限控制
- **二维码认证** (`qrcode_auth_handler.py`)：部分频道扫码绑定认证

---

## 3. 模型提供商管理

支持多家 LLM 提供商，统一抽象接口：

| 提供商 | 模块 | 说明 |
|--------|------|------|
| **OpenAI** | `openai_provider.py` | GPT-4o / GPT-4o-mini 等 |
| **Anthropic** | `anthropic_provider.py` | Claude 系列 |
| **Google Gemini** | `gemini_provider.py` | Gemini 2.0 / 2.5 等 |
| **Ollama** | `ollama_provider.py` | 本地 Ollama 服务 |
| **LM Studio** | `lmstudio_provider.py` | LM Studio 本地服务 |
| **OpenRouter** | `openrouter_provider.py` | OpenRouter 聚合网关 |
| **火山引擎** | （内置） | 火山引擎云模型 |

### 关键功能

- **Provider Manager** (`provider_manager.py`)：统一管理所有提供商的生命周期
- **OAuth 认证** (`oauth/`)：免费模型的 OAuth 2.1 授权流程
- **速率限制** (`rate_limiter.py`)：按 Provider/Model 的调用频率控制
- **重试机制** (`retry_chat_model.py`)：指数退避重试策略
- **多模态探测** (`multimodal_prober.py`)：自动检测模型是否支持视觉等多模态输入
- **能力基线缓存** (`model_capability_cache.py`)：缓存模型能力信息（工具调用、视觉等）

---

## 4. 本地模型支持

无需 API Key 即可使用本地大模型：

| 后端 | 说明 | 适用场景 |
|------|------|----------|
| **llama.cpp** | 内置 GGUF 推理引擎 | 跨平台，一键下载即用 |
| **Ollama** | 对接 Ollama 服务 | 已有 Ollama 环境的用户 |
| **LM Studio** | 对接 LM Studio 服务 | 图形化管理的用户 |

### 核心文件

- `local_models/model_manager.py` — 本地模型生命周期管理
- `local_models/download_manager.py` — llama.cpp 引擎与模型下载

---

## 5. 内置 Skills 能力

Skills 决定 QwenPaw **能做什么**。内置 **16 类 Skill**（均支持中英文）：

| Skill | 说明 | 关键能力 |
|-------|------|----------|
| **cron** | 定时任务管理 | 创建/编辑/删除 Cron 任务，日历视图 |
| **pdf** | PDF 文档处理 | 阅读、提取文本、摘要 |
| **docx** | Word 文档处理 | 读取、编辑、生成 .docx 文件 |
| **xlsx** | Excel 表格处理 | 读取、写入、分析 .xlsx 文件 |
| **pptx** | PowerPoint 处理 | 读取、生成演示文稿 |
| **news** | 新闻摘要 | 抓取并摘要新闻资讯 |
| **file_reader** | 文件读取 | 通用文件读取与内容提取 |
| **browser_cdp** | 无头浏览器 | CDP 协议操控浏览器（自动化操作） |
| **browser_visible** | 可视化浏览器 | 有界面浏览器操作（用户可见） |
| **channel_message** | 频道消息 | 通过指定频道发送消息 |
| **dingtalk_channel** | 钉钉专用 | 钉钉特有能力（发送卡片、审批等） |
| **chat_with_agent** | 智能体间通信 | 与其他智能体对话 |
| **make_plan** | 制定计划 | 结构化任务规划 |
| **make-skill** | 创建新 Skill | 引导式自定义技能开发 |
| **guidance** | 使用引导 | 新手引导与帮助说明 |
| **himalaya** | 高山工作流 | 特殊任务工作流模板 |
| **multi_agent_collaboration** | 多智能体协作 | 跨智能体任务协调 |
| **QA_source_index** | 知识库检索 | 基于 QA 对的知识索引与检索 |

---

## 6. 自定义 Skill 系统

用户可以创建自己的 Skill 来扩展 QwenPaw 的能力：

- **Skill 结构**：每个 Skill 是一个目录，包含 Markdown 定义的提示词和可选的脚本文件
- **自动发现**：放置在 skills 目录下即可被自动加载
- **多语言支持**：通过 `-zh` / `-en` 后缀区分语言版本
- **make-skill Skill**：内置引导式 Skill 创建向导
- **Skill Pool**：统一的技能池管理，支持启用/禁用/排序

### 相关模块

- `agents/skill_system/` — 技能系统的核心逻辑
- `agents/skills/` — 所有内置技能定义

---

## 7. 插件系统

插件是比 Skill 更深度的扩展方式，可以注入路由、Agent、Hook 等：

### 插件类型

| 类型 | 目录 | 示例 |
|------|------|------|
| **Bundle（捆绑包）** | `plugins/bundle/` | cloudpaw（云端增强）、qwenpaw-pet（桌面宠物） |
| **Tool（工具插件）** | `plugins/tool/` | qwen-image（通义万相）、wan27（万相）、gpt-image2（DALL·E） |

### 核心能力

- **插件注册表** (`registry.py`)：插件的发现与注册
- **插件加载器** (`loader.py`)：安全的插件加载流程
- **运行时管理** (`runtime.py`)：插件生命周期管理
- **校验机制** (`validation.py`)：安装前安全检查
- **架构约束** (`architecture.py`)：插件 API 兼容性保障
- **插件市场** (`market/`)：在线插件浏览与安装
- **下载目录** (`download_catalog.py`)：远程插件目录获取

### 示例插件

- **cloudpaw**：云端能力扩展（Agent 注入、路由设置）
- **qwenpaw-pet**：桌面宠物交互（补丁运行、审批流）
- **qwen-image**：通义万相图片生成
- **wan27**：万相图片生成
- **gpt-image2**：GPT Image 2 图片生成

---

## 8. MCP 工具集成

支持 **Model Context Protocol (MCP)** 工具集成：

- **MCP 客户端** (`app/mcp/client.py`)：连接外部 MCP 服务器
- **有状态客户端** (`stateful_client.py`)：带会话状态的 MCP 交互
- **监视器** (`watcher.py`)：监控 MCP 服务器状态变化
- **管理器** (`manager.py`)：统一管理多个 MCP 连接
- **白名单机制**：对 MCP 工具进行安全白名单控制

---

## 9. 记忆系统

多层记忆架构，让智能体"记住"事物：

| 记忆后端 | 类 | 说明 |
|----------|-----|------|
| **Markdown 文件** | `AgentMdManager` | 默认后端，以 MD 文件存储在本地 |
| **ReMe Light** | `ReMeLightMemoryManager` | 基于 ReMe-AI 的轻量记忆引擎 |
| **ADBPG (AnalyticDB)** | `ADBPGMemoryManager` | 云原生数据库后端（大规模记忆） |

### 记忆类型

- **身份记忆**：用户的偏好、基本信息
- **交互记忆**：历史对话的关键信息提取
- **经验记忆**：从任务执行中总结的经验教训
- **QA 记忆**：结构化问答知识对

### 核心文件

- `agents/memory/prompts.py` — 记忆读写提示词模板
- `agents/memory/base_memory_manager.py` — 记忆管理器基类

---

## 10. 主动交互与记忆进化

智能体不仅能被动响应，还能**主动行动**：

- **主动触发循环** (`memory/proactive/`)：后台定时评估是否需要主动联系用户
- **主动配置** (`ProactiveConfig`)：可配置的主动行为参数
- **主动任务** (`ProactiveTask`)：待执行的主动交互任务队列
- **生成响应** (`generate_proactive_response`)：根据上下文生成主动消息

### 典型场景

- 发现日程冲突时主动提醒
- 追踪的信息有更新时主动推送
- 长时间未交互时的关怀问候

---

## 11. 上下文管理

解决长对话中的上下文窗口限制：

- **轻量上下文管理器** (`context/light_context_manager.py`)：高效的上下文压缩与管理
- **基础上下文管理器** (`context/base_context_manager.py`)：上下文管理抽象接口
- **压缩提示词** (`context/compactor_prompts.py`)：上下文压缩的提示词模板
- **消息统计** (`context/as_msg_stat.py`)：Token 用量统计
- **消息处理器** (`context/as_msg_handler.py`)：消息预处理与转换
- **Agent 上下文** (`context/agent_context.py`)：单个智能体的上下文状态

---

## 12. 多智能体协作

支持创建多个独立智能体，各司其职并互相协作：

- **多智能体管理器** (`app/multi_agent_manager.py`)：智能体的 CRUD 与调度
- **动态路由** (`DynamicMultiAgentRunner`)：按请求头路由到对应智能体的 Runner
- **Agent 作用域中间件** (`AgentContextMiddleware`)：确保请求在正确的智能体上下文中执行
- **子 Agent 派生**：主智能体可以派生子 Agent 执行子任务
- **智能体间通信** (`chat_with_agent` Skill)：标准化智能体间消息协议
- **Inbox 系统** (`inbox_store.py`)：智能体间消息收件箱
- **Agent Config 监听** (`agent_config_watcher.py`)：热更新智能体配置

---

## 13. 定时任务（Cron）

内置强大的定时任务系统：

- **Cron 仓库** (`app/crons/repo/`)：任务的持久化存储
- **日志系统** (`app/crons/logs/`)：任务执行日志记录
- **APScheduler 集成**：基于 APScheduler 的可靠调度
- **日历视图**：控制台中可视化的任务日历
- **Cron Skill**：通过自然语言创建和管理定时任务

---

## 14. Coding 模式

内置类 IDE 的代码开发能力：

- **三面板 Web IDE**：代码编辑器 + 输出 + 对话
- **Python LSP 集成**：`python-lsp-server` 提供代码补全、跳转定义等
- **AST 搜索** (`ast-grep-cli`)：基于 AST 的代码模式匹配搜索
- **Coding Mode Mixin** (`agents/coding_mode_mixin.py`)：编码模式的智能体行为扩展
- **Coding Mode Router** (`routers/coding_mode.py`)：编码模式的 API 路由

---

## 15. 语音能力

### 语音输入

- **Whisper 集成**：OpenAI Whisper 语音转文字（可选依赖 `openai-whisper`）
- **SIP 电话接入**：通过 SIP 协议接听电话（可选依赖 `pyVoIP`）
- **LiveKit 集成**：实时语音通话（可选依赖 `livekit`）

### 语音输出

- **TTS（文本转语音）**：支持多种 TTS 引擎
- **语音路由** (`routers/voice.py`)：语音 API 统一入口

### 可选依赖组

```bash
pip install qwenpaw[whisper]    # Whisper 语音识别
pip install qwenpaw[sip]        # SIP 电话支持
pip install qwenpaw[sip-livekit] # LiveKit 实时语音
```

---

## 16. 安全防护体系

### 16.1 工具防护 (Tool Guard)

- **守护者模式** (`security/tool_guard/guardians/`)：多种安全规则守护者
- **规则引擎** (`security/tool_guard/rules/`)：可扩展的安全规则集
- **拦截目标**：
  - 危险 Shell 命令（`rm -rf /`、fork 炸弹、反向 shell）
  - 系统破坏性操作
  - 未授权的网络连接

### 16.2 文件访问守卫

- 限制访问敏感路径（`~/.ssh`、密钥文件、系统目录）
- 基于沙盒的文件操作隔离

### 16.3 技能安全扫描

- **扫描器** (`security/skill_scanner/`)：安装前自动扫描 Skill
- **分析器** (`analyzers/`)：多维度安全分析
  - 提示词注入检测
  - 命令注入检测
  - 硬编码密钥检测
  - 数据外泄风险检测
- **签名规则** (`rules/signatures/`)：已知攻击模式签名库
- **参考数据** (`data/`)：扫描参考数据集

### 16.4 认证与授权

- **Web 登录认证** (`app/auth.py`)：可选的控制台登录保护
- **密钥存储** (`security/secret_store.py`)：API Key 安全存储（支持 keyring）
- **审批流** (`app/approvals/`)：敏感操作的审批确认机制

### 16.5 ACP 权限

- **ACP 客户端/服务端** (`agents/acp/`)：Agent Client Protocol 权限模型
- **权限定义** (`permissions.py`)：细粒度权限控制
- **工具适配** (`tool_adapter.py`)：权限到工具调用的映射

---

## 17. Web 控制台

基于 Vue.js + Vite 构建的单页应用：

- **位置**：`console/` 目录
- **技术栈**：Vue 3 + TypeScript + Vite
- **构建产物**：嵌入到 Python 包中（`src/qwenpaw/console/`）
- **主要页面**：
  - **对话界面**：多轮对话、Markdown 渲染、代码高亮
  - **设置页面**：模型配置、频道设置、环境变量
  - **模型管理**：Provider 聚合视图、简洁模式
  - **定时任务**：日历视图、CRUD 管理
  - **Skills 管理**：启用/禁用/排序
  - **插件市场**：浏览与安装插件
  - **多智能体**：智能体切换与管理

### 控制台特性

- **宽屏模式**：适应不同屏幕尺寸
- **简洁模式**：扁平化导航
- **非阻塞消息发送**：自适应节流
- **每轮 Token 用量显示**：弹窗查看 Token 与上下文用量
- **Mermaid 图表渲染**：支持 Mermaid 语法图表
- **代码语法高亮**

---

## 18. 桌面应用（Tauri）

基于 Tauri 的跨平台桌面应用：

- **位置**：`src/qwenpaw/tauri/`
- **支持平台**：Windows 10+、macOS 14+
- **特点**：
  - 零配置启动
  - 自动打开浏览器界面
  - 端口持久化（跨重启保持）
  - 侧边车日志 (`sidecar_logging.py`)
  - 环境管理 (`env.py`)

---

## 19. 备份与恢复

完整的数据备份方案：

- **备份操作** (`backup/_ops/`)：备份的创建、恢复、列表
- **工具函数** (`backup/_utils/`)：备份辅助工具
- **签名验证** (`backup/_utils/signing/`)：备份完整性校验
- **启动恢复** (`cleanup_startup_restore_artifacts`)：启动时自动恢复
- **Docker 卷支持**：
  - `qwenpaw-data`：配置与数据
  - `qwenpaw-secrets`：API 密钥
  - `qwenpaw-backups`：备份归档

---

## 20. 可观测性

### Token 用量追踪

- **Token 用量模块** (`token_usage/`)：每次对话的 Token 消耗统计
- **Agent 统计** (`agent_stats/`)：智能体级别的使用统计

### 日志系统

- **结构化日志** (`utils/logging.py`)：统一的日志格式与级别管理
- **项目文件日志**：独立的日志文件输出
- **遥测** (`utils/telemetry.py`)：匿名使用数据收集（版本、OS、Python 版本、架构等）

### Langfuse 集成

- 支持 Langfuse agent loop 分组追踪

---

## 21. CLI 命令行

通过 `qwenpaw` 命令行工具管理整个应用：

| 命令 | 说明 |
|------|------|
| `qwenpaw init` | 初始化配置（交互式或 `--defaults` 快速模式） |
| `qwenpaw app` | 启动 Web 应用 |
| `qwenpaw uninstall` | 卸载（`--purge` 完全删除） |
| `qwenpaw doctor` | 健康检查（支持插件扩展） |

### CLI 入口

- `cli/main.py` — Click-based CLI 主入口
- `__main__.py` — 支持 `python -m qwenpaw` 运行

---

## 22. ACP 协议支持

实现 **Agent Client Protocol (ACP)**：

- **ACP 核心** (`agents/acp/core.py`)：协议核心逻辑
- **ACP 客户端** (`agents/acp/client.py`)：作为 ACP 客户端连接其他 Agent
- **ACP 服务端** (`agents/acp/server.py`)：作为 ACP 服务端接受连接
- **ACP 服务** (`agents/acp/service.py`)：ACP 服务管理
- **权限系统** (`agents/acp/permissions.py`)：ACP 细粒度权限
- **工具适配** (`agents/acp/tool_adapter.py`)：ACP 工具调用适配

---

## 功能矩阵总览

| 功能域 | 功能点 | 状态 |
|--------|--------|------|
| **接入** | Web Console | ✅ |
| | 钉钉 | ✅ |
| | 飞书 | ✅ |
| | 企业微信 | ✅ |
| | 微信 | ✅ |
| | Discord | ✅ |
| | Telegram | ✅ |
| | QQ | ✅ |
| | iMessage | ✅ |
| | Matrix | ✅ |
| | Mattermost | ✅ |
| | MQTT | ✅ |
| | SIP 电话 | ✅ (可选) |
| | 通义小 Yi | ✅ |
| | 腾讯元宝 | ✅ |
| **模型** | OpenAI | ✅ |
| | Anthropic (Claude) | ✅ |
| | Google Gemini | ✅ |
| | Ollama | ✅ |
| | LM Studio | ✅ |
| | OpenRouter | ✅ |
| | 火山引擎 | ✅ |
| | llama.cpp 本地 | ✅ |
| | OAuth 免费模型 | ✅ |
| **能力** | PDF/Office 处理 | ✅ |
| | 新闻摘要 | ✅ |
| | 浏览器自动化 | ✅ |
| | 图片生成（多引擎） | ✅ (插件) |
| | 定时任务 | ✅ |
| | Coding 模式 | ✅ |
| | 语音输入/输出 | ✅ (可选) |
| | 自定义 Skill | ✅ |
| **智能** | 多层记忆 | ✅ |
| | 主动交互 | ✅ |
| | 上下文压缩 | ✅ |
| | 多智能体协作 | ✅ |
| | 子 Agent 派生 | ✅ |
| **扩展** | 插件系统 | ✅ |
| | MCP 工具 | ✅ |
| | ACP 协议 | ✅ |
| **安全** | 工具防护 | ✅ |
| | 文件守卫 | ✅ |
| | 技能扫描 | ✅ |
| | Web 认证 | ✅ |
| | 审批流 | ✅ |
| **运维** | Web 控制台 | ✅ |
| | 桌面应用 (Tauri) | ✅ Beta |
| | Docker 部署 | ✅ |
| | 备份/恢复 | ✅ |
| | CLI | ✅ |

---

*文档生成时间：2026-06-23 | 基于 QwenPaw v1.1.12 源码分析*
