---
name: excel
description: "当用户需要创建、生成或导出 Excel (.xlsx) 文件时使用此技能。包括：将数据表格转换为 Excel 文件；根据模板或规范生成带格式的电子表格；创建包含公式、图表、条件格式、数据验证的专业 Excel 报表；将 CSV/JSON/文本数据导出为格式化的 .xlsx 文件。当用户明确要求生成 Excel 文件或提到 '导出为 Excel'、'生成 xlsx'、'做个表格' 时触发。不适用于编辑或修复已有的 Excel 文件（使用 xlsx 技能），也不适用于创建 Word 文档或 PDF 文件。"
license: Proprietary. LICENSE.txt has complete terms
metadata:
  builtin_skill_version: "1.0"
---

> **重要说明：** 所有 `scripts/` 路径均相对于此技能目录。
> 运行方式：`cd {this_skill_dir} && python scripts/...`
> 或使用 `execute_shell_command` 的 `cwd` 参数。

# Excel 文件创建指南

## 前置条件

- **openpyxl**：用于 Excel 文件创建和格式化
- **pandas**：用于数据准备和处理

## 创建工作流

### 1. 准备数据

使用 pandas 或直接从用户提供的数据源构建数据：

```python
import pandas as pd

# 从字典创建
data = {
    '姓名': ['张三', '李四', '王五'],
    '部门': ['技术部', '市场部', '财务部'],
    '薪资': [15000, 12000, 18000],
}
df = pd.DataFrame(data)
```

### 2. 创建 Excel 文件

使用 openpyxl 创建带格式的 Excel 文件：

```python
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils.dataframe import dataframe_to_rows

wb = Workbook()
ws = wb.active
ws.title = '工作表1'

# 写入表头（带格式）
header_font = Font(name='微软雅黑', bold=True, size=11, color='FFFFFF')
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

# 写入数据行
data_font = Font(name='微软雅黑', size=10)
data_alignment = Alignment(horizontal='center', vertical='center')
for row_idx, row_data in enumerate(dataframe_to_rows(df, index=False, header=False), 2):
    for col_idx, value in enumerate(row_data, 1):
        cell = ws.cell(row=row_idx, column=col_idx, value=value)
        cell.font = data_font
        cell.alignment = data_alignment
        cell.border = thin_border

# 自动调整列宽
for col in ws.columns:
    max_length = 0
    col_letter = col[0].column_letter
    for cell in col:
        if cell.value:
            max_length = max(max_length, len(str(cell.value)))
    ws.column_dimensions[col_letter].width = max_length + 4

wb.save('output.xlsx')
```

### 3. 添加公式

```python
# 求和
ws['D1'] = '合计'
ws['D2'] = '=SUM(B2:C2)'

# 平均值
ws['E1'] = '平均值'
ws['E2'] = '=AVERAGE(B2:C2)'

# 条件判断
ws['F1'] = '评级'
ws['F2'] = '=IF(B2>=90,"优秀",IF(B2>=60,"合格","不合格"))'
```

### 4. 图表

```python
from openpyxl.chart import BarChart, Reference

chart = BarChart()
chart.title = '销售统计'
chart.x_axis.title = '月份'
chart.y_axis.title = '金额'

data_ref = Reference(ws, min_col=2, min_row=1, max_col=3, max_row=12)
cats_ref = Reference(ws, min_col=1, min_row=2, max_row=12)
chart.add_data(data_ref, titles_from_data=True)
chart.set_categories(cats_ref)

ws.add_chart(chart, 'E1')
```

### 5. 条件格式

```python
from openpyxl.formatting.rule import CellIsRule

# 高亮大于 10000 的单元格
ws.conditional_formatting.add(
    'B2:B100',
    CellIsRule(operator='greaterThan', formula=['10000'],
               fill=PatternFill(start_color='C6EFCE', end_color='C6EFCE', fill_type='solid'),
               font=Font(color='006100')),
)
```

### 6. 数据验证

```python
from openpyxl.worksheet.datavalidation import DataValidation

# 下拉列表
dv = DataValidation(type='list', formula1='"选项A,选项B,选项C"', allow_blank=True)
dv.error = '请从下拉列表中选择'
dv.errorTitle = '输入错误'
ws.add_data_validation(dv)
dv.add('A2:A100')
```

### 7. 多工作表

```python
# 创建多个工作表
ws1 = wb.active
ws1.title = '汇总'

ws2 = wb.create_sheet('明细')
ws3 = wb.create_sheet('图表')

# 复制数据
for row in dataframe_to_rows(df_detail, index=False, header=True):
    ws2.append(row)
```

## 输出要求

1. **专业格式**：统一使用专业字体，合理的列宽和行高
2. **零错误**：确保无公式错误（#REF!、#DIV/0!、#VALUE! 等）
3. **清晰结构**：表头加粗/着色，数据行对齐，必要时添加边框
4. **文件名**：使用有意义的中文或英文文件名，以 `.xlsx` 结尾
5. **路径说明**：向用户说明文件保存的路径

## 示例场景

### 创建员工信息表
```python
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

wb = Workbook()
ws = wb.active
ws.title = '员工信息'

headers = ['工号', '姓名', '部门', '职位', '入职日期', '薪资']
header_style = Font(bold=True, color='FFFFFF', size=11)
header_fill = PatternFill(start_color='4472C4', end_color='4472C4', fill_type='solid')

for col, header in enumerate(headers, 1):
    cell = ws.cell(row=1, column=col, value=header)
    cell.font = header_style
    cell.fill = header_fill
    cell.alignment = Alignment(horizontal='center')

# 列宽
widths = [12, 10, 12, 12, 14, 10]
for i, w in enumerate(widths, 1):
    ws.column_dimensions[chr(64 + i)].width = w

wb.save('员工信息表.xlsx')
```

### 创建销售报表
```python
import pandas as pd
from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

# 准备数据
df = pd.DataFrame({
    '月份': ['1月', '2月', '3月', '4月', '5月', '6月'],
    '销售额': [120000, 135000, 110000, 150000, 165000, 180000],
    '利润': [24000, 27000, 22000, 30000, 33000, 36000],
})

wb = Workbook()
ws = wb.active
ws.title = '销售报表'

# 写入数据
from openpyxl.utils.dataframe import dataframe_to_rows
for row in dataframe_to_rows(df, index=False, header=True):
    ws.append(row)

# 格式化表头
for cell in ws[1]:
    cell.font = Font(bold=True, color='FFFFFF', size=11)
    cell.fill = PatternFill(start_color='4472C4', end_color='4472C4', fill_type='solid')
    cell.alignment = Alignment(horizontal='center')

# 添加图表
chart = BarChart()
chart.title = '上半年销售趋势'
chart.y_axis.title = '金额（元）'
data_ref = Reference(ws, min_col=2, min_row=1, max_col=3, max_row=7)
cats_ref = Reference(ws, min_col=1, min_row=2, max_row=7)
chart.add_data(data_ref, titles_from_data=True)
chart.set_categories(cats_ref)
ws.add_chart(chart, 'E1')

wb.save('销售报表.xlsx')
```

## 注意事项

- 优先使用 openpyxl 而非 xlsxwriter（openpyxl 支持更全面的 Excel 功能）
- 大量数据时使用 pandas 处理，openpyxl 格式化
- 始终考虑文件的编码和兼容性
- 如用户未指定文件位置，保存在当前工作目录
