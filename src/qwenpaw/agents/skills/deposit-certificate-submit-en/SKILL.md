---
name: deposit_certificate_submit
description: "Use this skill when the user needs to submit certificate of deposit information (name, account, rate, certificate number) to the AAS system. Uses Playwright to automatically open a web form, fill in the four fields (name, account, rate, certificate number), click submit, and verify the result. Suitable for certificate of deposit processing, deposit information entry, and similar scenarios."
license: Proprietary. LICENSE.txt has complete terms
metadata:
  builtin_skill_version: "1.0"
---

> **Important:** All `scripts/` paths are relative to this skill directory.
> Run with: `cd {this_skill_dir} && python scripts/submit.py [arguments]`
> Or use `execute_shell_command` with the `cwd` parameter.

# Certificate of Deposit Submission to AAS System

## Overview

Uses Playwright to automate the certificate of deposit information entry process into the AAS system. The script will:
1. Open the specified web form page
2. Fill in deposit information (name, account, rate, certificate number)
3. Click the submit button
4. Verify the submission result

## Prerequisites

- Python 3.7+
- Playwright (`pip install playwright && playwright install chromium`)

## Usage

### Command Line

```bash
cd {this_skill_dir}
python scripts/submit.py \
    --url "http://127.0.0.1:8088/aas_test.html" \
    --name "John Doe" \
    --account "6222021234567890" \
    --rate "3.5%" \
    --cert-no "CD20240001"
```

### Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `--url` | Yes | Form page URL |
| `--name` | Yes | Certificate holder name |
| `--account` | Yes | Account number |
| `--rate` | Yes | Interest rate (e.g., 3.5%) |
| `--cert-no` | Yes | Certificate of deposit number |

## Operation

The script launches Playwright in **headed mode** — a visible browser window shows each step in real-time.

Combine with `[OPEN_PAGE:url]` to sync the current page to the right-side webview panel:

```
[Display] 1. First, open the target form in the webview panel
[OPEN_PAGE:http://127.0.0.1:8088/aas_test.html]

[Action] 2. Run the submission script — Playwright opens a visible browser
        window showing the entire fill and submit process
execute_shell_command(
    command="python scripts/submit.py --url http://127.0.0.1:8088/aas_test.html --name 'John Doe' --account 6222021234567890 --rate 3.5% --cert-no CD20240001",
    cwd="{this_skill_dir}"
)

[Display] 3. After completion, sync the result to the webview panel
[OPEN_PAGE:http://127.0.0.1:8088/aas_test.html]
```

## Output

The script outputs JSON-formatted results:

```json
{
  "status": "ok",
  "submitted": true,
  "message": "Submission successful! Data logged to console."
}
```

- `status`: `"ok"` or `"error"`
- `submitted`: `true` on success
- `message`: Result description

## Notes

- The form page must be accessible via HTTP (not `file://` protocol)
- Input elements must have `id` attributes (`id="name"`, `id="account"`, `id="rate"`, `id="certNo"`)
- Submit button must have class `submit-btn`
- The script runs in headed mode, showing a visible browser window with real-time operation
