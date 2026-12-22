#!/usr/bin/env python3
"""Third pass: table definitions + row 83/84 fills + B-column + formats."""
from openpyxl import load_workbook

SRC = '/home/z/my-project/upload/Performance_Fee_NAV_Calculation_Corrected.xlsx'
wb = load_workbook(SRC)
idws = wb['INVESTOR DATA']

print('=== INVESTOR DATA table definitions ===')
import openpyxl
print('  openpyxl version:', openpyxl.__version__)
for name, tbl in idws.tables.items():
    if isinstance(tbl, str):
        print(f'  {name}: ref={tbl}')
        continue
    print(f'  {name}: range={tbl.ref} displayName={tbl.displayName}')
    try:
        cols = [c.name for c in tbl.tableColumns]
        print(f'    columns({len(cols)}): {cols[:8]}{"..." if len(cols) > 8 else ""}')
    except Exception as e:
        print('    col err:', e)

print('\n=== Fills rows 83-84 (A..H) + reference rows ===')
def fillof(r, c):
    cell = idws.cell(row=r, column=c)
    f = cell.fill
    if f is None or f.patternType is None:
        return None
    rgb = getattr(f.fgColor, 'rgb', None)
    return rgb if isinstance(rgb, str) else f'theme{f.fgColor.theme}' if f.fgColor.type == 'theme' else str(f.fgColor.type)
for r in (3, 26, 71, 72, 82, 83, 84, 85, 87):
    row = [f'{col}{r}={fillof(r, ci)}' for ci, col in enumerate('ABCDEFGH', 1)]
    print('  ', row)

print('\n=== B column rows 55-59 + row 98 ===')
for r in (55, 56, 57, 58, 59, 98):
    print(f'  B{r}: {idws.cell(row=r, column=2).value!r}  C{r}: {idws.cell(row=r, column=3).value!r}')

print('\n=== Number formats cols I..W row 3 and row 88 ===')
for r in (3, 88):
    fmts = {c: idws.cell(row=r, column=ci).number_format for ci, c in enumerate('IJKLMNOPQRSTUVW', 9)}
    print(f'  row {r}:', fmts)

print('\n=== J col formulas/static (rows 3-5, 83-87) + G83/G84/G26 ===')
for r in (3, 4, 5, 26, 83, 84, 85, 86, 87):
    print(f'  J{r}: {idws.cell(row=r, column=10).value!r}   G{r}: {idws.cell(row=r, column=7).value!r}   H{r}: {idws.cell(row=r, column=8).value!r}')

print('\n=== ACCOUNTS M18 / M32 (mgt fee totals for dashboard G50) ===')
acc = wb['ACCOUNTS']
for addr in ('M16', 'M17', 'M18', 'M31', 'M32', 'I99', 'J99', 'I2', 'J2'):
    print(f'  {addr}: {acc[addr].value!r}')

print('\n=== Dashboard G11/G20/Q91 fills & formats done; Q91 value ===')
d = wb['KGF 2.2 DASHBOARD']
print('  Q91:', d['Q91'].value, ' fmt:', d['Q91'].number_format)
print('  F65 (EQUITY =G52*80%):', d['F65'].value, ' fmt:', d['F65'].number_format)
print('  G20 (ALPHA =G11-Q91):', d['G20'].value)

print('\n=== INVESTOR DATA W2 header + row 2 fills for M2 rename check ===')
print('  M2 fill:', fillof(2, 13), ' M2 border left/right:', idws['M2'].border.left.style, idws['M2'].border.right.style)
