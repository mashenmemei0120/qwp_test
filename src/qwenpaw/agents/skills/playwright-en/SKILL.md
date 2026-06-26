---
name: playwright
description: "Use this skill when the user needs to automate web browser operations. This includes: filling forms, clicking buttons, extracting web data, taking screenshots for verification, file upload/download, multi-page operations, etc. Uses the built-in browser_use tool (based on Playwright) for browser automation. Can send page URLs to the frontend webview panel via [OPEN_PAGE:url] for real-time display. Suitable for web data collection, system operations, automated testing, and similar scenarios."
license: Proprietary. LICENSE.txt has complete terms
metadata:
  builtin_skill_version: "1.0"
---

> **Important:** This skill uses the built-in `browser_use` tool (based on Playwright) for browser automation.
> Usage: `browser_use(action="...", **kwargs)`

# Playwright Browser Automation Guide

## Overview

`browser_use` is a Playwright-based browser automation tool supporting:
- Start/stop browser
- Page navigation (forward/back/reload)
- Element interaction (click, type, select, hover, drag)
- Form filling
- Screenshots and page snapshots
- JavaScript execution
- File upload/download
- Multi-tab management
- Dialog handling
- Network request monitoring

## Basic Usage

### Start Browser

```json
{"action": "start", "headed": true}
```

Parameters:
- `headed`: Show browser window (default false, headless)
- `private_mode`: Disable CDP, use Playwright directly
- `executable_path`: Custom browser executable path
- `browser_args`: Extra Chromium launch arguments

### Open Page

```json
{"action": "open", "url": "https://example.com"}
```

### Get Page Snapshot

```json
{"action": "snapshot"}
```

Returns the page's accessibility tree (aria snapshot) with ref numbers for all interactive elements.

### Click Element

```json
{"action": "click", "ref": 3}
```

`ref` number from the `snapshot` result.

### Type Text

```json
{"action": "type", "ref": 5, "value": "text to input"}
```

### Fill Form (Batch)

```json
{"action": "fill_form", "fields": {"name": "John", "account": "123456", "rate": "3.5%"}}
```

### Take Screenshot

```json
{"action": "screenshot"}
```

Returns a screenshot image of the current page.

### Execute JavaScript

```json
{"action": "evaluate", "script": "document.title"}
```

### Wait for Element

```json
{"action": "wait", "selector": ".result-class", "timeout": 5000}
```

### Multi-Tab Management

```json
{"action": "tabs"}
```

List all tabs. Navigate to new URL to create a new tab.

### Close Browser

```json
{"action": "close"}
```

## Integration with Webview Panel (Unified Operation Mode)

The right-side webview panel IS the Playwright operation target. No separate browser window needs to be launched externally. Playwright's operations are displayed to the user in real-time through the webview panel.

### Workflow

```
[OPEN_PAGE:target-url]      → Opens the target page in the right-side webview
browser_use(action=...)     → Playwright operates on the same page in the background
[OPEN_PAGE:target-url]      → Syncs the updated state back to the webview
```

**Key rules**:
- No need to call `browser_use(action="start")` — the webview panel IS the browser
- After `[OPEN_PAGE:url]` opens a page, Playwright operations **target that same page**
- Use `[OPEN_PAGE:url]` again to refresh the webview with the latest state after operations

### Example

Complete workflow for operating a form page directly in the webview panel:

```
[Display] 1. Open the form page in the right-side webview
[OPEN_PAGE:http://localhost:8080/form.html]

[Action] 2. Playwright opens the same page in the background
browser_use(action="open", url="http://localhost:8080/form.html")

[Action] 3. Get page snapshot to understand form structure
snapshot = browser_use(action="snapshot")

[Action] 4. Fill form fields
browser_use(action="fill_form", fields={
    "name": "John Doe",
    "account": "6222021234567890",
    "rate": "3.5%",
})

[Display] 5. Refresh the webview to show the filled form
[OPEN_PAGE:http://localhost:8080/form.html]

[Action] 6. Screenshot to verify
browser_use(action="screenshot")

[Action] 7. Click submit button
browser_use(action="click", ref=5)

[Action] 8. Screenshot to confirm submission
browser_use(action="screenshot")
```

### Best Practices

1. **Show first, then operate**: Always use `[OPEN_PAGE:url]` first to show the page, so the user sees the operation target
2. **Sync after operations**: Use `[OPEN_PAGE:url]` after each key operation to refresh the webview
3. **Control the webview with `[OPEN_PAGE:url]`**: To switch what's displayed on the right side, just output `[OPEN_PAGE:url]` with the new URL
4. **No start/close needed**: No need to call `start` and `close` — the webview panel is always available

## Common Scenarios

### Scenario 1: Form Submission

```python
# 1. Open form page
browser_use(action="open", url="http://localhost:8080/form.html")
# 2. Display in frontend
# [OPEN_PAGE:http://localhost:8080/form.html]
# 3. Get snapshot
snapshot = browser_use(action="snapshot")
# 4. Fill form
browser_use(action="fill_form", fields={
    "name": "John Doe",
    "account": "6222021234567890",
})
# 5. Click submit
browser_use(action="click", ref=5)
# 6. Screenshot to confirm
browser_use(action="screenshot")
```

### Scenario 2: Data Collection

```python
# 1. Open target site
browser_use(action="open", url="https://example.com/data")
# 2. Wait for data to load
browser_use(action="wait", selector=".data-table", timeout=10000)
# 3. Extract page text
result = browser_use(action="evaluate", script="document.body.innerText")
# 4. Save screenshot
browser_use(action="screenshot")
```

### Scenario 3: Multi-Page Operations

```python
# 1. Open first page
browser_use(action="open", url="https://example.com/page1")
# 2. Open second page in new tab
browser_use(action="open", url="https://example.com/page2")
# 3. List all tabs
tabs = browser_use(action="tabs")
# 4. View current page
snapshot = browser_use(action="snapshot")
# 5. Close browser
browser_use(action="close")
```

### Scenario 4: File Download

```python
# 1. Open download page
browser_use(action="open", url="https://example.com/download")
# 2. Trigger download
browser_use(action="click", ref=3)
# 3. Files saved to workspace downloads directory
```

## Notes

1. **Screenshot vs Snapshot**: `screenshot` returns page image; `snapshot` returns accessibility tree with ref numbers
2. **Element Selection**: Prefer using `ref` from `snapshot` for element interaction
3. **Wait Time**: Use `wait` action after operations that trigger page loading
4. **File Download**: Saved to `{workspace_dir}/downloads/`
5. **Dialog Handling**: Use `handle_dialog` for alert/confirm/prompt dialogs
6. **Network**: Use `network_requests` to monitor page network activity
7. **Security**: `evaluate` and `run_code` execute arbitrary JavaScript - use with caution
8. **Headless Mode**: Default is headless (no window); set `headed: true` to show browser window
