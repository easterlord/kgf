#!/usr/bin/env python3
"""
Zip-level surgery on the delivered workbook:
  1. Restore the 40 Google-Sheets ticker cached values (V7:AC11 on DASHBOARD)
     so Excel shows the NEPSE block instead of #NAME? (openpyxl stripped caches).
  2. Drop fullCalcOnLoad so Excel does NOT force-recalculate the __xludf
     DUMMYFUNCTION cells (Excel cannot evaluate them; cached values stand).
  Every formula WITHOUT a cached result (all the KGF calculations) is computed
  by Excel/LibreOffice/Google Sheets on load — standard openpyxl-file behavior.
"""
import re
import shutil
import zipfile

FILE = '/home/z/my-project/download/Performance_Fee_NAV_Calculation_Corrected.xlsx'
TMP = '/tmp/kgf_patched.xlsx'

CACHES = {
    'V7': 'Index', 'W7': 'Open', 'X7': 'High', 'Y7': 'Low', 'Z7': 'Close',
    'AA7': 'Point Change', 'AB7': '% Change', 'AC7': 'Turnover',
    'V8': 'NEPSE Index', 'W8': 2597.73, 'X8': 2601.11, 'Y8': 2589.5,
    'Z8': 2600.93, 'AA8': 2.84, 'AB8': 0.1, 'AC8': 3192854194.84,
    'V9': 'Sensitive Index', 'W9': 477.16, 'X9': 477.92, 'Y9': 475.57,
    'Z9': 477.26, 'AA9': 0.43, 'AB9': 0.09, 'AC9': 1094151453.2,
    'V10': 'Float Index', 'W10': 181.65, 'X10': 181.77, 'Y10': 181.05,
    'Z10': 181.75, 'AA10': 0.15, 'AB10': 0.08, 'AC10': 3138202913.7,
    'V11': 'Sensitive Float Index', 'W11': 162.48, 'X11': 162.57,
    'Y11': 161.75, 'Z11': 162.43, 'AA11': 0.19, 'AB11': 0.12, 'AC11': 1094151453.2,
}


def esc(s):
    return str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


with zipfile.ZipFile(FILE) as zin:
    names = zin.namelist()
    parts = {n: zin.read(n) for n in names}

sheet_xml = parts['xl/worksheets/sheet1.xml'].decode('utf-8')
patched = 0
for addr, val in CACHES.items():
    pattern = re.compile(r'<c r="%s"([^>]*)><f>(.*?)</f><v></v></c>' % addr)
    m = pattern.search(sheet_xml)
    if not m:
        raise SystemExit(f'cell {addr}: pattern not found — aborting')
    attrs = m.group(1)
    t_attr = ' t="str"' if isinstance(val, str) else ''
    repl = f'<c r="{addr}"{attrs}{t_attr}><f>{m.group(2)}</f><v>{esc(val)}</v></c>'
    sheet_xml = sheet_xml[:m.start()] + repl + sheet_xml[m.end():]
    patched += 1
print(f'patched {patched} ticker cells with cached values')
parts['xl/worksheets/sheet1.xml'] = sheet_xml.encode('utf-8')

wbxml = parts['xl/workbook.xml'].decode('utf-8')
assert ' fullCalcOnLoad="1"' in wbxml
wbxml = wbxml.replace(' fullCalcOnLoad="1"', '')
parts['xl/workbook.xml'] = wbxml.encode('utf-8')
print('removed fullCalcOnLoad from calcPr')

with zipfile.ZipFile(TMP, 'w', zipfile.ZIP_DEFLATED) as zout:
    for n in names:                     # preserve original entry order
        zout.writestr(n, parts[n])
shutil.move(TMP, FILE)
print('saved:', FILE)

# ---- verify ----
from openpyxl import load_workbook
wbv = load_workbook(FILE, data_only=True)
dv = wbv['KGF 2.2 DASHBOARD']
print('\nverify caches: Z8 =', dv['Z8'].value, '| V7 =', dv['V7'].value,
      '| AC8 =', dv['AC8'].value, '| N91 =', dv['N91'].value, '(computed on load)')
wbf = load_workbook(FILE)
print('calcPr fullCalcOnLoad:', wbf.calculation.fullCalcOnLoad)
print('chart:', len(wbf['KGF Chart']._charts), '| images:', len(wbf['KGF 2.2 DASHBOARD']._images),
      '| tables:', sum(len(wbf[n].tables) for n in wbf.sheetnames))
print('G11:', wbf['KGF 2.2 DASHBOARD']['G11'].value, '| F71:', wbf['KGF 2.2 DASHBOARD']['F71'].value)
