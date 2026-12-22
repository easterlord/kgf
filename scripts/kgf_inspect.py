#!/usr/bin/env python3
"""Inspect the KGF workbook: structure, formulas, charts, merges, calc mode."""
import zipfile
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

SRC = '/home/z/my-project/upload/Performance_Fee_NAV_Calculation_Corrected.xlsx'

print('=== ZIP parts (charts/media/tables) ===')
with zipfile.ZipFile(SRC) as z:
    for n in z.namelist():
        if any(k in n for k in ('chart', 'media', 'drawing', 'table', 'pivot')):
            print(' ', n)

wb = load_workbook(SRC)
print('\n=== Sheets ===')
for name in wb.sheetnames:
    ws = wb[name]
    print(f'  {name!r}: dims={ws.dimensions} max_row={ws.max_row} max_col={ws.max_column} '
          f'charts={len(ws._charts)} images={len(ws._images)} state={ws.sheet_state}')
print('  calcMode:', wb.calculation.calcMode, ' fullCalcOnLoad:', wb.calculation.fullCalcOnLoad)
print('  defined names:', list(wb.defined_names.keys())[:10] if hasattr(wb.defined_names, 'keys') else wb.defined_names)

idws = wb['INVESTOR DATA']
print('\n=== INVESTOR DATA row 1 (params) ===')
for col in range(1, 26):
    c = idws.cell(row=1, column=col)
    if c.value is not None:
        print(f'  {get_column_letter(col)}1: {c.value!r}  (fmt={c.number_format!r})')

print('\n=== INVESTOR DATA row 2 (headers) ===')
for col in range(1, 26):
    c = idws.cell(row=2, column=col)
    if c.value is not None:
        print(f'  {get_column_letter(col)}2: {c.value!r}')

print('\n=== INVESTOR DATA sample old formulas (row 3, 42, 87) ===')
for r in (3, 42, 87):
    for col in range(1, 24):
        c = idws.cell(row=r, column=col)
        if c.value is not None:
            v = repr(c.value)
            if len(v) > 80:
                v = v[:80] + '…'
            print(f'  {get_column_letter(col)}{r}: {v}')

print('\n=== INVESTOR DATA col A values + type (rows 3-10, 83-87) ===')
for r in list(range(3, 11)) + list(range(83, 88)):
    c = idws.cell(row=r, column=1)
    print(f'  A{r}: {c.value!r} type={type(c.value).__name__} fmt={c.number_format!r}')

print('\n=== INVESTOR DATA rows 88-98 (template + totals) ===')
for r in range(88, 99):
    vals = []
    for col in range(1, 24):
        c = idws.cell(row=r, column=col)
        if c.value is not None:
            vals.append(f'{get_column_letter(col)}{r}={c.value!r}')
    if vals:
        print(' ', vals)

print('\n=== INVESTOR DATA rows 99-110 (notes / new nav) ===')
for r in range(99, 111):
    vals = []
    for col in range(1, 26):
        c = idws.cell(row=r, column=col)
        if c.value is not None:
            v = str(c.value)
            if len(v) > 60:
                v = v[:60] + '…'
            vals.append(f'{get_column_letter(col)}{r}={v!r}')
    if vals:
        print(' ', vals)

print('\n=== INVESTOR DATA merged ranges (first 30) ===')
mr = list(idws.merged_cells.ranges)
print('  count:', len(mr))
for m in mr[:30]:
    print('  ', m)

dash = wb['KGF 2.2 DASHBOARD']
print('\n=== DASHBOARD: max row/col, merged count ===')
print('  dims:', dash.dimensions, 'max_row:', dash.max_row, 'max_col:', dash.max_column,
      'merges:', len(dash.merged_cells.ranges))
print('\n=== DASHBOARD key cells (non-empty, rows 1-30) ===')
for r in range(1, 31):
    vals = []
    for col in range(1, 14):
        c = dash.cell(row=r, column=col)
        if c.value is not None:
            v = str(c.value)
            if len(v) > 50:
                v = v[:50] + '…'
            vals.append(f'{get_column_letter(col)}{r}={v!r}')
    if vals:
        print(' ', vals)

print('\n=== DASHBOARD rows 45-95 (non-empty) ===')
for r in range(45, 96):
    vals = []
    for col in range(1, 14):
        c = dash.cell(row=r, column=col)
        if c.value is not None:
            v = str(c.value)
            if len(v) > 60:
                v = v[:60] + '…'
            vals.append(f'{get_column_letter(col)}{r}={v!r}')
    if vals:
        print(' ', vals)

acc = wb['ACCOUNTS']
print('\n=== ACCOUNTS rows 1-12 (col A-H) ===')
for r in range(1, 13):
    vals = []
    for col in range(1, 9):
        c = acc.cell(row=r, column=col)
        if c.value is not None:
            v = str(c.value)
            if len(v) > 60:
                v = v[:60] + '…'
            vals.append(f'{get_column_letter(col)}{r}={v!r}')
    if vals:
        print(' ', vals)

kchart = wb['KGF Chart']
print('\n=== KGF Chart sheet ===')
print('  dims:', kchart.dimensions, 'charts:', len(kchart._charts), 'images:', len(kchart._images))
for r in range(1, 4):
    print('  ', [kchart.cell(row=r, column=c).value for c in range(1, 3)])
