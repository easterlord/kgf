#!/usr/bin/env python3
"""Final integrity check of the DELIVERED (non-recalced) file."""
import zipfile
from openpyxl import load_workbook

OUT = '/home/z/my-project/download/Performance_Fee_NAV_Calculation_Corrected.xlsx'
wbv = load_workbook(OUT, data_only=True)   # cached values
wbf = load_workbook(OUT)                   # formulas

print('=== sheets & objects ===')
print('  sheets:', wbf.sheetnames)
for n in wbf.sheetnames:
    ws = wbf[n]
    print(f'  {n}: charts={len(ws._charts)} images={len(ws._images)} tables={len(ws.tables)}')
print('  fullCalcOnLoad:', wbf.calculation.fullCalcOnLoad)

with zipfile.ZipFile(OUT) as z:
    parts = z.namelist()
    print('  zip charts:', sum(1 for p in parts if p.startswith('xl/charts/chart')),
          '| media:', sum(1 for p in parts if p.startswith('xl/media/image')),
          '| tables:', sum(1 for p in parts if p.startswith('xl/tables/table')),
          '| comments:', sum(1 for p in parts if 'comment' in p.lower()))

print('\n=== Google-Sheets ticker caches intact (dashboard) ===')
dash_v, dash_f = wbv['KGF 2.2 DASHBOARD'], wbf['KGF 2.2 DASHBOARD']
for addr, want in (('Z8', 2600.93), ('N91', 2600.93), ('V7', 'Index'), ('W8', 2597.73)):
    print(f'  {addr}: cached={dash_v[addr].value!r} (want {want!r}) formula={dash_f[addr].value!r}')
print('  Q91 cached:', dash_v['Q91'].value, ' G20 cached:', dash_v['G20'].value)

print('\n=== edited cells (delivered) ===')
idw, idf = wbv['INVESTOR DATA'], wbf['INVESTOR DATA']
print('  J1:', idf['J1'].value, '| T1:', idf['T1'].value, '| M2:', idf['M2'].value)
print('  R3:', idf['R3'].value)
print('  B58:', idf['B58'].value, '| B87:', idf['B87'].value)
print('  T98:', idf['T98'].value, '| U98:', idf['U98'].value, '| W98:', idf['W98'].value)
print('  G11:', dash_f['G11'].value, '| F71:', dash_f['F71'].value)
exf = wbf['EXITS & REDEMPTIONS']
print('  EXITS P6:', exf['P6'].value)
print('  EXITS Q6:', exf['Q6'].value)
print('  EXITS U7:', exf['U7'].value)
print('  EXITS A5 header:', exf['A5'].value)

print('\n=== comments present ===')
n = 0
for sh in wbf.sheetnames:
    for row in wbf[sh].iter_rows():
        for c in row:
            if c.comment is not None:
                n += 1
                print(f'  {sh}!{c.coordinate}: {c.comment.text[:60]!r}')
print('  total comments:', n)

print('\n=== audit-block + notes ===')
for r in (107, 109, 116, 118, 123, 130):
    v = idf.cell(row=r, column=2).value
    print(f'  B{r}: {str(v)[:80]!r}')

print('\n=== merges on EXITS (expect none except none) / widths ok ===')
print('  EXITS merges:', list(exf.merged_cells.ranges)[:5])
print('  INVESTOR DATA new merge R1:S1 present:',
      any(str(m) == 'R1:S1' for m in idf.merged_cells.ranges))
