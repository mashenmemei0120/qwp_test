#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
实物券存单信息提交脚本

使用 Playwright（有头模式）打开指定网页表单，填写实物券存单信息
（姓名、账号、费率、编号）并提交。浏览器窗口会实时显示操作过程。

用法:
    python scripts/submit.py --url <表单URL> --name <姓名> --account <账号> --rate <费率> --cert-no <编号>

示例:
    python scripts/submit.py \\
        --url "http://127.0.0.1:8088/aas_test.html" \\
        --name "张三" \\
        --account "6222021234567890" \\
        --rate "3.5%" \\
        --cert-no "CD20240001"
"""

import argparse
import json
import sys
import time

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('{"status": "error", "message": "请先安装 Playwright: pip install playwright && playwright install chromium"}')
    sys.exit(1)


def submit_certificate(url: str, name: str, account: str, rate: str, cert_no: str,
                       timeout: int = 30000) -> dict:
    """
    打开指定网页表单，填写存单信息并提交（有头模式）。

    浏览器窗口会实时显示操作过程。配合 `[OPEN_PAGE:url]` 可将当前状态
    同步到任务模块右侧的网页视图中展示。

    Args:
        url: 表单页面 URL
        name: 姓名
        account: 账号
        rate: 费率
        cert_no: 存单编号
        timeout: 超时时间（毫秒）

    Returns:
        包含执行结果的字典
    """
    result = {"status": "ok", "submitted": False, "message": ""}

    with sync_playwright() as p:
        # 启动浏览器（有头模式，用户可实时看到操作过程）
        browser = p.chromium.launch(
            headless=False,
            args=["--no-sandbox", "--disable-setuid-sandbox"],
        )
        context = browser.new_context(
            viewport={"width": 1280, "height": 800},
            locale="zh-CN",
        )
        page = context.new_page()

        try:
            # 1. 打开表单页面
            print(f'[step] 正在打开表单页面: {url}')
            page.goto(url, wait_until="networkidle", timeout=timeout)
            print(f'[step] ✓ 页面加载成功: {page.title()}')

            # 2. 填写姓名
            print(f'[step] 填写姓名: {name}')
            page.fill('input#name', name)
            time.sleep(0.3)

            # 3. 填写账号
            print(f'[step] 填写账号: {account}')
            page.fill('input#account', account)
            time.sleep(0.3)

            # 4. 填写费率
            print(f'[step] 填写费率: {rate}')
            page.fill('input#rate', rate)
            time.sleep(0.3)

            # 5. 填写存单编号
            print(f'[step] 填写存单编号: {cert_no}')
            page.fill('input#certNo', cert_no)
            time.sleep(0.3)

            # 6. 点击提交按钮
            print('[step] 正在点击提交按钮...')
            page.click('button.submit-btn')
            time.sleep(1)

            # 7. 验证提交结果
            success_msg = page.locator('.message.success')
            if success_msg.is_visible(timeout=5000):
                msg_text = success_msg.text_content() or "提交成功"
                result["submitted"] = True
                result["message"] = msg_text
                print(f'[result] ✓ {msg_text}')
            else:
                result["message"] = "提交后未检测到成功提示"
                print(f'[result] ? {result["message"]}')

        except Exception as e:
            result["status"] = "error"
            result["message"] = f"执行异常: {str(e)}"

        finally:
            # 等待 3 秒让用户看到结果，然后关闭浏览器
            time.sleep(3)
            browser.close()

    return result


def main():
    parser = argparse.ArgumentParser(description="实物券存单信息提交到 AAS 系统")
    parser.add_argument("--url", required=True, help="表单页面 URL（如 http://127.0.0.1:8088/aas_test.html）")
    parser.add_argument("--name", required=True, help="姓名")
    parser.add_argument("--account", required=True, help="账号")
    parser.add_argument("--rate", required=True, help="费率（如 3.5%）")
    parser.add_argument("--cert-no", required=True, dest="cert_no", help="存单编号")

    args = parser.parse_args()

    print("=== 实物券存单提交 ===")
    print(f"目标URL: {args.url}")
    print(f"姓名: {args.name}")
    print(f"账号: {args.account}")
    print(f"费率: {args.rate}")
    print(f"编号: {args.cert_no}")
    print("正在启动浏览器（有头模式）...\n")

    result = submit_certificate(
        url=args.url,
        name=args.name,
        account=args.account,
        rate=args.rate,
        cert_no=args.cert_no,
    )

    print(f'\n=== 执行结果 ===')
    print(json.dumps(result, ensure_ascii=False, indent=2))

    if result["status"] != "ok":
        sys.exit(1)


if __name__ == "__main__":
    main()
