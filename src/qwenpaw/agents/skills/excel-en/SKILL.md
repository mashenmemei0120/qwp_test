---
name: excel
description: "Use this skill when the user needs to create, generate, or export an Excel (.xlsx) file. This includes: converting data tables to Excel files; generating formatted spreadsheets from templates or specifications; creating professional Excel reports with formulas, charts, conditional formatting, and data validation; exporting CSV/JSON/text data as formatted .xlsx files. Trigger when the user explicitly asks to generate an Excel file or mentions 'export to Excel', 'create xlsx', 'make a spreadsheet'. Do NOT trigger for editing or repairing existing Excel files (use the xlsx skill), or for creating Word documents or PDF files."
license: Proprietary. LICENSE.txt has complete terms
metadata:
  builtin_skill_version: "1.0"
---

> **Important:** All `scripts/` paths are relative to this skill directory.
> Run with: `cd {this_skill_dir} && python scripts/...`
> Or use `execute_shell_command` with the `cwd` parameter.

# Excel File Creation Guide

## Prerequisites

- **openpyxl**: Excel file creation and formatting
- **pandas**: Data preparation and processing

## Workflow

### 1. Prepare Data

Use pandas or build data directly from user-provided sources:

```python
import pandas as pd

# Create from dictionary
data = {
    'Name': ['Alice', 'Bob', 'Charlie'],
    'Department': ['Engineering', 'Marketing', 'Finance'],
    'Salary': [15000, 12000, 18000],
}
df = pd.DataFrame(data)
```

### 2. Create Excel File

Use openpyxl to create a formatted Excel file:

```python
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils.dataframe import dataframe_to_rows

wb = Workbook()
ws = wb.active
ws.title = 'Sheet1'

# Write header with formatting
header_font = Font(name='Arial', bold=True, size=11, color='FFFFFF')
header_fill = PatternFill(start_color='4472C4', end_color='4472C4', fill_type='solid')
header_alignment = Alignment(horizontal='center', vertical='center')
thin_border = Border(
    left=Side(style='thin'),
    right=Side(style='thin'),
    top=Side(style='thin'),
    bottom=Side(style='thin'),
)

for col_idx, col_name in enumerate(df.columns, 1):
    cell = ws.cell(row=1, column=col_idx, value=col_name)
    cell.font = header_font
    cell.fill = header_fill
    cell.alignment = header_alignment
    cell.border = thin_border

# Write data rows
data_font = Font(name='Arial', size=10)
data_alignment = Alignment(horizontal='center', vertical='center')
for row_idx, row_data in enumerate(dataframe_to_rows(df, index=False, header=False), 2):
    for col_idx, value in enumerate(row_data, 1):
        cell = ws.cell(row=row_idx, column=col_idx, value=value)
        cell.font = data_font
        cell.alignment = data_alignment
        cell.border = thin_border

# Auto-adjust column widths
for col in ws.columns:
    max_length = 0
    col_letter = col[0].column_letter
    for cell in col:
        if cell.value:
            max_length = max(max_length, len(str(cell.value)))
    ws.column_dimensions[col_letter].width = max_length + 4

wb.save('output.xlsx')
```

### 3. Add Formulas

```python
# Sum
ws['D1'] = 'Total'
ws['D2'] = '=SUM(B2:C2)'

# Average
ws['E1'] = 'Average'
ws['E2'] = '=AVERAGE(B2:C2)'

# Conditional
ws['F1'] = 'Rating'
ws['F2'] = '=IF(B2>=90,"Excellent",IF(B2>=60,"Pass","Fail"))'
```

### 4. Charts

```python
from openpyxl.chart import BarChart, Reference

chart = BarChart()
chart.title = 'Sales Statistics'
chart.x_axis.title = 'Month'
chart.y_axis.title = 'Amount'

data_ref = Reference(ws, min_col=2, min_row=1, max_col=3, max_row=12)
cats_ref = Reference(ws, min_col=1, min_row=2, max_row=12)
chart.add_data(data_ref, titles_from_data=True)
chart.set_categories(cats_ref)

ws.add_chart(chart, 'E1')
```

### 5. Conditional Formatting

```python
from openpyxl.formatting.rule import CellIsRule

# Highlight cells greater than 10000
ws.conditional_formatting.add(
    'B2:B100',
    CellIsRule(operator='greaterThan', formula=['10000'],
               fill=PatternFill(start_color='C6EFCE', end_color='C6EFCE', fill_type='solid'),
               font=Font(color='006100')),
)
```

### 6. Data Validation

```python
from openpyxl.worksheet.datavalidation import DataValidation

# Dropdown list
dv = DataValidation(type='list', formula1='"Option A,Option B,Option C"', allow_blank=True)
dv.error = 'Please select from the dropdown list'
dv.errorTitle = 'Invalid Input'
ws.add_data_validation(dv)
dv.add('A2:A100')
```

### 7. Multiple Worksheets

```python
# Create multiple worksheets
ws1 = wb.active
ws1.title = 'Summary'

ws2 = wb.create_sheet('Details')
ws3 = wb.create_sheet('Charts')

# Copy data
for row in dataframe_to_rows(df_detail, index=False, header=True):
    ws2.append(row)
```

## Output Requirements

1. **Professional formatting**: Use consistent professional fonts, appropriate column widths and row heights
2. **Zero errors**: Ensure no formula errors (#REF!, #DIV/0!, #VALUE!, etc.)
3. **Clear structure**: Bold/colored headers, aligned data rows, borders where appropriate
4. **File name**: Use meaningful names ending in `.xlsx`
5. **Path**: Inform the user where the file was saved

## Example Scenarios

### Create Employee Information Table
```python
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

wb = Workbook()
ws = wb.active
ws.title = 'Employees'

headers = ['ID', 'Name', 'Department', 'Position', 'Hire Date', 'Salary']
header_style = Font(bold=True, color='FFFFFF', size=11)
header_fill = PatternFill(start_color='4472C4', end_color='4472C4', fill_type='solid')

for col, header in enumerate(headers, 1):
    cell = ws.cell(row=1, column=col, value=header)
    cell.font = header_style
    cell.fill = header_fill
    cell.alignment = Alignment(horizontal='center')

# Column widths
widths = [12, 10, 12, 12, 14, 10]
for i, w in enumerate(widths, 1):
    ws.column_dimensions[chr(64 + i)].width = w

wb.save('employee_list.xlsx')
```

### Create Sales Report
```python
import pandas as pd
from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Font, PatternFill, Alignment

# Prepare data
df = pd.DataFrame({
    'Month': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    'Revenue': [120000, 135000, 110000, 150000, 165000, 180000],
    'Profit': [24000, 27000, 22000, 30000, 33000, 36000],
})

wb = Workbook()
ws = wb.active
ws.title = 'Sales Report'

# Write data
from openpyxl.utils.dataframe import dataframe_to_rows
for row in dataframe_to_rows(df, index=False, header=True):
    ws.append(row)

# Format header
for cell in ws[1]:
    cell.font = Font(bold=True, color='FFFFFF', size=11)
    cell.fill = PatternFill(start_color='4472C4', end_color='4472C4', fill_type='solid')
    cell.alignment = Alignment(horizontal='center')

# Add chart
chart = BarChart()
chart.title = 'H1 Sales Trend'
chart.y_axis.title = 'Amount ($)'
data_ref = Reference(ws, min_col=2, min_row=1, max_col=3, max_row=7)
cats_ref = Reference(ws, min_col=1, min_row=2, max_row=7)
chart.add_data(data_ref, titles_from_data=True)
chart.set_categories(cats_ref)
ws.add_chart(chart, 'E1')

wb.save('sales_report.xlsx')
```

## Notes

- Prefer openpyxl over xlsxwriter (openpyxl supports more comprehensive Excel features)
- Use pandas for large data processing, openpyxl for formatting
- Always consider file encoding and compatibility
- If the user doesn't specify a location, save to the current working directory
