#!/usr/bin/env python3
"""Dump all sheets of the KGF workbook: headers, formulas, key cells."""
import sys
from openpyxl import load_workbook

PATH = "/home/z/my-project/upload/Performance_Fee_NAV_Calculation_Corrected.xlsx"

wb = load_workbook(PATH, data_only=False)
print("SHEETS:", wb.sheetnames)
for name in wb.sheetnames:
    ws = wb[name]
    print(f"\n===== {name}  dims={ws.dimensions}  max_row={ws.max_row} max_col={ws.max_column} =====")
    # For each sheet print first rows fully (formulas), then sample
    max_r = min(ws.max_row, 200)
    for r in range(1, max_r + 1):
        vals = []
        for c in range(1, min(ws.max_column, 30) + 1):
            cell = ws.cell(row=r, column=c)
            v = cell.value
            if v is None:
                continue
            vals.append(f"{cell.coordinate}={v!r}")
        if vals:
            print(f"R{r}: " + " | ".join(vals[:12]))
    if ws.max_row > 200:
        print(f"... ({ws.max_row - 200} more rows)")
