#!/usr/bin/env python3
"""Second-pass inspection: merges, stray rows, tables, styles."""
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

SRC = '/home/z/my-project/upload/Performance_Fee_NAV_Calculation_Corrected.xlsx'
wb = load_workbook(SRC)

dash = wb['KGF 2.2 DASHBOARD']
print('=== DASHBOARD merged ranges ===')
for m in dash.merged_cells.ranges:
    print('  ', m)

print('\n=== DASHBOARD rows 30-44 (non-empty) ===')
for r in range(30, 45):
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

print('\n=== DASHBOARD key cell formats ===')
for addr in ('B11', 'G11', 'F71', 'G52', 'G20', 'B91', 'H91'):
    c = dash[addr]
    print(f'  {addr}: value={c.value!r} fmt={c.number_format!r} font_bold={c.font.bold} '
          f'fill={c.fill.fgColor.rgb if c.fill and c.fill.patternType else None}')

print('\n=== DASHBOARD row heights / col widths (sample) ===')
print('  row 11 height:', dash.row_dimensions[11].height)
for col in ('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'):
    d = dash.column_dimensions.get(col)
    print(f'  col {col}: width={d.width if d else None}')

idws = wb['INVESTOR DATA']
print('\n=== INVESTOR DATA non-empty cells rows 106-1034 (stray content) ===')
found = 0
for r in range(106, 1035):
    vals = []
    for col in range(1, 24):
        c = idws.cell(row=r, column=col)
        if c.value is not None:
            vals.append(f'{get_column_letter(col)}{r}={str(c.value)[:40]!r}')
    if vals:
        found += 1
        if found <= 20:
            print(' ', vals)
print('  total rows with content beyond 105:', found)

print('\n=== INVESTOR DATA styles (header + data cells) ===')
for addr in ('A1', 'L1', 'M1', 'Q1', 'A2', 'C2', 'M2', 'A3', 'C3', 'G3', 'I3', 'R3', 'B98', 'I98', 'A87', 'H83', 'C83'):
    c = idws[addr]
    fill = c.fill.fgColor.rgb if c.fill and c.fill.patternType else None
    print(f'  {addr}: v={str(c.value)[:30]!r} fmt={c.number_format!r} bold={c.font.bold} '
          f'fill={fill} font={c.font.name},{c.font.size} color={c.font.color.rgb if c.font.color else None}')

print('\n=== INVESTOR DATA col widths ===')
for col in 'ABCDEFGHIJKLMNOPQRSTUVW':
    d = idws.column_dimensions.get(col)
    print(f'  {col}: {d.width if d else None}', end='  ')
print()

print('\n=== Tables per sheet ===')
for name in wb.sheetnames:
    ws = wb[name]
    if ws.tables:
        print(f'  {name}: {len(ws.tables)} tables -> {list(ws.tables.keys())[:8]}')

print('\n=== ACCOUNTS rows 50-60 + beyond (stray) ===')
acc = wb['ACCOUNTS']
found = 0
for r in range(50, 1093):
    vals = []
    for col in range(1, 26):
        c = acc.cell(row=r, column=col)
        if c.value is not None:
            vals.append(f'{get_column_letter(col)}{r}={str(c.value)[:30]!r}')
    if vals:
        found += 1
        if found <= 12:
            print(' ', vals)
print('  rows with content beyond 49:', found)

print('\n=== TRADE LOG / ATTENDANCE stray content ===')
for name in ('TRADE LOG', 'ATTENDANCE'):
    ws = wb[name]
    found = 0
    last = 0
    for r in range(1, ws.max_row + 1):
        for col in range(1, ws.max_column + 1):
            if ws.cell(row=r, column=col).value is not None:
                last = r
                break
    print(f'  {name}: last non-empty row = {last}')

print('\n=== KGF Chart object ===')
ch = wb['KGF Chart']._charts[0]
print('  type:', type(ch).__name__, ' title:', ch.title, ' anchor:', getattr(ch, 'anchor', None))
try:
    print('  series count:', len(ch.series))
    s = ch.series[0]
    print('  val ref:', s.val.numRef.f if s.val and s.val.numRef else None)
    print('  cat ref:', s.cat.numRef.f if s.cat and s.cat.numRef else (s.cat.strRef.f if s.cat and s.cat.strRef else None))
except Exception as e:
    print('  series read error:', e)

print('\n=== ACCOUNTS D3/D4/D10 number check ===')
for addr in ('A3', 'A10', 'D3', 'D4', 'D10'):
    c = acc[addr]
    print(f'  {addr}: {c.value!r} type={type(c.value).__name__} fmt={c.number_format!r}')

print('\n=== INVESTOR DATA B col values rows 3-5, 55-60, 87 ===')
for r in (3, 4, 5, 55, 56, 57, 58, 59, 60, 87):
    print(f'  B{r}: {idws.cell(row=r, column=2).value!r}  C{r}: {idws.cell(row=r, column=3).value!r}')
