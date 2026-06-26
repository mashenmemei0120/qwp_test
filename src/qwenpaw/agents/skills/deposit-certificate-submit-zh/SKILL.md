---
name: deposit_certificate_submit
description: "当用户需要将实物券存单信息（姓名、账号、费率、存单编号）提交到 AAS 系统时使用此技能。使用 Playwright 自动打开指定网页表单，填写四个字段（姓名、账号、费率、存单编号），点击提交按钮，并验证提交结果。适用于实物券业务处理、存单信息录入等场景。"
license: Proprietary. LICENSE.txt has complete terms
metadata:
  builtin_skill_version: "1.0"
---

> **重要说明：** 所有 `scripts/` 路径均相对于此技能目录。
> 运行方式：`cd {this_skill_dir} && python scripts/submit.py [参数]`
> 或使用 `execute_shell_command` 的 `cwd` 参数。

# 实物券存单提交到 AAS 系统

## 概述

使用 Playwright 自动化完成实物券存单信息录入 AAS 系统的流程。脚本会：
1. 打开指定的网页表单页面
2. 填写存单信息（姓名、账号、费率、存单编号）
3. 点击提交按钮
4. 验证提交结果

## 前置条件

- Python 3.7+
- Playwright（`pip install playwright && playwright install chromium`）

## 使用方法

### 命令行运行

```bash
cd {this_skill_dir}
python scripts/submit.py \
    --url "http://127.0.0.1:8088/aas_test.html" \
    --name "张三" \
    --account "6222021234567890" \
    --rate "3.5%" \
    --cert-no "CD20240001"
```


### 参数说明

| 参数 | 必填 | 说明 |
|------|------|------|
| `--url` | 是 | 表单页面 URL |
| `--name` | 是 | 存单持有人姓名 |
| `--account` | 是 | 账号 |
| `--rate` | 是 | 费率（如 3.5%、4.0%） |
| `--cert-no` | 是 | 存单编号 |

### 操作方式

脚本以**有头模式**启动 Playwright 浏览器，用户可实时看到每一步操作。

配合 `[OPEN_PAGE:url]` 将当前页面同步到任务模块右侧的网页视图：

```
[展示] 1. 先在右侧网页视图打开目标表单
[OPEN_PAGE:http://127.0.0.1:8088/aas_test.html]

[动作] 2. 运行提交脚本 — Playwright 会启动一个有头浏览器窗口，
        用户可直接看到填写和提交的完整过程
execute_shell_command(
    command="python scripts/submit.py --url http://127.0.0.1:8088/aas_test.html --name 张三 --account 6222021234567890 --rate 3.5% --cert-no CD20240001",
    cwd="{this_skill_dir}"
)

[展示] 3. 操作完成后，将结果同步到右侧网页视图
[OPEN_PAGE:http://127.0.0.1:8088/aas_test.html]
```

## 输出说明

脚本执行后输出 JSON 格式的结果：

```json
{
  "status": "ok",
  "submitted": true,
  "message": "提交成功！数据已打印到控制台。"
}
```

- `status`: `"ok"` 或 `"error"`
- `submitted`: `true` 表示提交成功
- `message`: 结果描述

## 注意事项

- 确保表单页面可通过 HTTP 访问（脚本不支持 `file://` 协议）
- 表单的 input 元素必须包含 `id` 属性（`id="name"`、`id="account"`、`id="rate"`、`id="certNo"`）
- 提交按钮需包含 class `submit-btn`
- 脚本以有头模式运行，会弹出浏览器窗口实时显示操作过程
