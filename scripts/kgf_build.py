#!/usr/bin/env python3
"""
KGF Performance Fee workbook — spec update (Dec 2026).

Applies the official KGF Performance Fee spec to
Performance_Fee_NAV_Calculation_Corrected.xlsx:
  1. Parameters: Period Start (J1), Calendar Days in Period (T1), fee rate Q1.
  2. INVESTOR DATA rows 3-97: guarded crystallization formulas with 2-decimal
     paisa rounding; days-held replaces months; totals row 98 completed.
  3. New EXITS & REDEMPTIONS sheet (Step 4 mid-year full/partial exits) with
     the 3 historical withdrawals reconciled against ACCOUNTS.
  4. DASHBOARD fixes: G11 ROI denominator, F71 AI&Algo allocation reference.
  5. Data audit: SN renumbering, same-date NAV highlight rows 83-84,
     top-up consolidation check block.
"""
import copy as _copy
import datetime
import sys

from openpyxl import load_workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

SRC = '/home/z/my-project/upload/Performance_Fee_NAV_Calculation_Corrected.xlsx'
OUT = '/home/z/my-project/download/Performance_Fee_NAV_Calculation_Corrected.xlsx'

# ---- workbook palette (matched to the existing file) -----------------------
HDR_FILL = PatternFill('solid', fgColor='FFD0E0E3')   # header gray-blue
ORANGE_FILL = PatternFill('solid', fgColor='FFFF9900')  # totals / params
ORANGE2_FILL = PatternFill('solid', fgColor='FFFF6D01')  # section header
AMBER_FILL = PatternFill('solid', fgColor='FFFFD966')   # audit highlight (83-84)
INPUT_FILL = PatternFill('solid', fgColor='FFFFF2CC')   # yellow = input cells
RED_FONT = Font(name='Roboto', size=10, bold=True, color='FF9C0006')
NOTE_FONT = Font(name='Roboto', size=10, italic=True, color='FF7F7F7F')
THIN = Side(style='thin', color='FFB7B7B7')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)


def copy_style(src, dst):
    """Copy font/fill/border/alignment/number_format from src cell to dst."""
    dst.font = _copy.copy(src.font)
    dst.fill = _copy.copy(src.fill)
    dst.border = _copy.copy(src.border)
    dst.alignment = _copy.copy(src.alignment)
    dst.number_format = src.number_format


wb = load_workbook(SRC)
wb.calculation.fullCalcOnLoad = True

# ============================================================================
# 1 · INVESTOR DATA — parameters, formulas, totals, audit
# ============================================================================
ws = wb['INVESTOR DATA']

# ---- 1a. Parameter strip (row 1) -------------------------------------------
# I1 label + J1 value = Period Start Date (2026-07-17, Shrawan 01, 2083)
copy_style(ws['N1'], ws['I1'])           # label style (same as 'Crystalization Date')
ws['I1'] = 'Period Start Date'
copy_style(ws['O1'], ws['J1'])           # value style (date)
ws['J1'] = datetime.datetime(2026, 7, 17)
ws['J1'].number_format = 'mmmm d, yyyy'

# Calendar Days in Period (D): label merged R1:S1, value T1 = O1-J1+1
copy_style(ws['P1'], ws['R1'])
ws['R1'] = 'Calendar Days in Period (D)'
ws.merge_cells('R1:S1')
copy_style(ws['M1'], ws['T1'])           # value style (same red fill as Closing NAV)
ws['T1'] = '=$O$1-$J$1+1'
ws['T1'].number_format = '0'
ws['T1'].comment = Comment(
    'D = Period End − Period Start + 1 (actual calendar days).\n'
    'FY 2083/84 (17 Jul 2026 → 16 Jul 2027) = 365.\n'
    'A period containing 29 February (e.g. FY 2084/85) automatically = 366.',
    'KGF Spec Update')
ws['J1'].comment = Comment(
    'Period Start Date — Shrawan 01, 2083 (2026-07-17).\n'
    'Investors who joined before this date are counted from it (d = D).',
    'KGF Spec Update')

# ---- 1b. Header rename (M2) -------------------------------------------------
ws['M2'] = 'Days Held in Period (d)'

# ---- 1c. Crystallization formulas, rows 3-97 --------------------------------
FORMULAS = {
    'B': '=IF(C{r}="","",ROW()-2)',
    'I': '=IF(G{r}="","",G{r}/H{r})',
    'K': '=IF(I{r}="","",I{r}*\'KGF 2.2 DASHBOARD\'!$B$11)',
    'M': '=IF(A{r}="","",$O$1-MAX(A{r},$J$1)+1)',
    'N': '=IF(I{r}="","",I{r}*$M$1)',
    'O': '=IF(N{r}="","",N{r}-J{r})',
    'P': '=IF(J{r}="","",O{r}/J{r})',
    'Q': '=IF(O{r}="","",IF(O{r}>0,"Eligible","Not Eligible"))',
    'R': '=IF(O{r}="","",IF(O{r}>0,ROUND(O{r}*$Q$1,2),0))',
    'S': '=IF(N{r}="","",ROUND(N{r}-R{r},2))',
    'T': '=IF(J{r}="","",MAX(J{r},N{r}-R{r}))',
    'U': '=IF(R{r}="","",R{r}/$M$1)',
    'V': '=IF(I{r}="","",I{r}-U{r})',
    'W': '=IF(V{r}="","",T{r}/V{r})',
}
for r in range(3, 98):
    for col, tpl in FORMULAS.items():
        ws[f'{col}{r}'] = tpl.format(r=r)
    ws[f'M{r}'].number_format = '0'      # days held = whole days

# ---- 1d. Totals row 98 -------------------------------------------------------
copy_style(ws['S98'], ws['T98'])
ws['T98'] = '=SUM(T3:T97)'
copy_style(ws['V98'], ws['U98'])
ws['U98'] = '=SUM(U3:U97)'
ws['B98'] = '=COUNT(B3:B97)'
# W98 already = T98/V98 — it now evaluates once T98 is populated.

# ---- 1e. Refresh the stale correction notes (B101/B103) ----------------------
ws['B101'] = ('CORRECTED (Dec 2026): Performance fee (col R) = ROUND(Profit × Performance Fee Rate '
              '(cell Q1), 2) — 2-decimal paisa rounding. The months/12 factor was removed because profit '
              'already reflects the holding period; share deduction (col U) uses the ROUNDED fee.')
ws['B103'] = ('TO VERIFY: Rows 85-87 entry dates (1-3 Jan 2026) fall before the FY start of 17 Jul 2026. '
              'Col M (Days Held in Period) counts them from the period start (d = D = 365), per spec — '
              'MAX(entry date, period start).')

# ---- 1f. Same-date NAV audit highlight (rows 83-84) --------------------------
for r in (83, 84):
    for col in 'ABCDEFGH':
        cell = ws[f'{col}{r}']
        cell.fill = AMBER_FILL
    h = ws[f'H{r}']
    f = _copy.copy(h.font)
    f = Font(name=f.name, size=f.size, bold=True, color='FF9C0006')
    h.font = f
    name = ws[f'C{r}'].value
    ws[f'C{r}'].comment = Comment(
        'AUDIT (KGF Step 1 — everyone joining on the same day pays the same NAV):\n'
        f'{name} is booked at Entry NAV 9.71 dated 2026-08-16, while rows 72-82 '
        'carry the same entry date 2026-08-16 at NAV 9.98.\n'
        'Confirm the true entry date(s) or correct the NAV to 9.98 — see the DATA AUDIT block below the table.',
        'KGF Spec Update')

# ---- 1g. DATA AUDIT block (rows 107-130) -------------------------------------
def note(r, text, font=None):
    c = ws.cell(row=r, column=2, value=text)
    c.font = font or Font(name='Roboto', size=10)
    c.alignment = Alignment(vertical='center')
    return c

def audit_val(r, formula, fmt='#,##0.00', bold=True, color=None):
    c = ws.cell(row=r, column=6, value=formula)   # column F
    c.number_format = fmt
    c.font = Font(name='Roboto', size=10, bold=bold, color=color or 'FF000000')
    c.alignment = Alignment(horizontal='left')
    return c

copy_style(ws['B98'], ws['B107'])
ws['B107'] = 'DATA AUDIT — KGF Performance Fee spec update (Dec 2026)'

note(108, '1) SERIAL NUMBERS: SN 56 was skipped (old row 57 = SN 55, old row 58 = SN 57). SNs are now '
          'formula-driven =IF(C3="","",ROW()-2) and run 1-85 sequentially; B98 counts 85 investors.')
note(109, '2) SAME-DATE NAV CHECK — investors entering on the same date must receive that date\u2019s NAV. '
          'Rows 83-84 (highlighted amber) disagree with rows 72-82:')
note(110, '    Rows 72-82 (11 investors) — booked NAV:')
audit_val(110, '=H72', '0.00')
note(111, '    Rows 83-84 (KING\u2019S COLLEGE PVT. LTD (2), Bikram Timalsina) — booked NAV:')
audit_val(111, '=H83', '0.00', color='FF9C0006')
note(112, '    NAV gap on the same entry date (2026-08-16):')
audit_val(112, '=H72-H83', '0.00')
note(113, '    Row 83 (KING\u2019S COLLEGE (2)) shares at booked NAV 9.71:')
audit_val(113, '=G83/H83')
note(114, '    Row 83 shares if the same-date NAV 9.98 applies:')
audit_val(114, '=G83/H72')
note(115, '    Share difference pending confirmation:')
audit_val(115, '=G83/H72-G83/H83')
note(116, '    ACTION: confirm the true entry dates of rows 83-84, or correct their Entry NAV to 9.98 '
          '(shares, watermark checks and fees then recompute automatically).', NOTE_FONT)
note(118, '3) TOP-UP CONSOLIDATION CHECK — KGF Step 1: a top-up adds shares at that day\u2019s NAV and adds '
          'the top-up amount to the watermark (W). Investors with two rows:')
note(119, '    Bikram Timalsina (rows 84 & 86) — combined shares (S1 + S2):')
audit_val(119, '=I84+I86')
note(120, '    Bikram Timalsina — combined watermark (W1 + W2):')
audit_val(120, '=J84+J86')
note(121, '    Bikram Timalsina — W − G row 84:')
audit_val(121, '=J84-G84')
note(122, '    Bikram Timalsina — W − G row 86:')
audit_val(122, '=J86-G86')
note(123, '    Bikram Timalsina — status:')
audit_val(123, '=IF(AND(ROUND(J84-G84,2)=0,ROUND(J86-G86,2)=0),'
               '"OK — each watermark equals its own investment (top-up rule holds)","CHECK")')
note(124, '    Bikram Timalsina — implied entry NAV row 84 (= G ÷ shares):')
audit_val(124, '=G84/I84', '0.0000', bold=False)
note(125, '    Bikram Timalsina — implied entry NAV row 86 (= G ÷ shares):')
audit_val(125, '=G86/I86', '0.0000', bold=False)
note(126, '    (booked Entry NAVs: 9.71 and 9.04 — implied NAVs match, confirming the top-up rows are consistent)')
note(127, '    KING\u2019S COLLEGE PVT. LTD (rows 26 & 83) — combined shares (S1 + S2):')
audit_val(127, '=I26+I83')
note(128, '    KING\u2019S COLLEGE PVT. LTD — combined watermark (W1 + W2):')
audit_val(128, '=J26+J83')
note(129, '    KING\u2019S COLLEGE PVT. LTD — W − G row 26 / row 83:')
audit_val(129, '=J26-G26')
note(130, '    NOTE: row 26 is a pre-NAV (yellow) investor — its watermark 100,000.00 is the end-of-cycle-2.1 '
          'portfolio value, not fresh cash; cash invested was:')
audit_val(130, '=G26')

# ============================================================================
# 2 · KGF 2.2 DASHBOARD — ROI denominator + AI & ALGO reference
# ============================================================================
dash = wb['KGF 2.2 DASHBOARD']
dash['G11'] = '=(B11-H91)/H91'    # ROI = return ÷ initial FY NAV (H91 = 8.86)
dash['F71'] = '=G52*10%'          # 10% of Net Asset (G52), was blank E52

# ============================================================================
# 3 · EXITS & REDEMPTIONS — new sheet (Step 4: mid-year exits)
# ============================================================================
if 'EXITS & REDEMPTIONS' in wb.sheetnames:
    del wb['EXITS & REDEMPTIONS']
ex = wb.create_sheet('EXITS & REDEMPTIONS', 3)
ex.sheet_properties.tabColor = 'FFFF6D01'

ex['B1'] = 'KGF — EXITS & REDEMPTIONS (Step 4: mid-year full & partial exit)'
ex['B1'].font = Font(name='Arial', size=14, bold=True, color='FF1F3864')
note1 = ('Fee on exit = 15% × max(0, P\u2096) × d ÷ D — D = calendar days in the period (365, or 366 if it '
         'contains 29 February); d = days held in the period, counting both the first and the last day.')
note2 = ('Fees and payouts are rounded to 2 decimals (paisa). A partial exit of k shares takes its '
         'proportional watermark W\u2096 = W × k ÷ S, so the watermark per share never changes. An exit on '
         'the crystallization date uses d ÷ D = 1.')
ex['B2'] = note1
ex['B2'].font = Font(name='Arial', size=10, italic=True, color='FF595959')
ex['B3'] = note2
ex['B3'].font = Font(name='Arial', size=10, italic=True, color='FF595959')

HEADERS = [
    ('A', 'No.', 5), ('B', 'Investor Name / SN', 34), ('C', 'Entry Date', 12.5),
    ('D', 'Period Start Date', 12.5), ('E', 'Period End Date', 12.5), ('F', 'Exit Date', 12.5),
    ('G', 'Total Shares Held (S)', 13), ('H', 'Current Watermark (W)', 14),
    ('I', 'Shares Redeemed (k)', 13), ('J', 'Exit NAV (N_exit)', 11),
    ('K', 'Period Days (D)', 9.5), ('L', 'Days Held (d)', 9.5),
    ('M', 'Proportional Watermark (W_k)', 14), ('N', 'Gross Exit Value (V_k)', 13),
    ('O', 'Exit Profit (P_k)', 12), ('P', 'Prorated Performance Fee (F)', 14),
    ('Q', 'Net Payout to Investor', 13), ('R', 'Remaining Shares', 12),
    ('S', 'Remaining Watermark', 13), ('T', 'W/Share Before', 11), ('U', 'W/Share After', 12),
    ('V', 'ACCOUNTS Cash (recorded)', 13), ('W', 'Δ recorded − payout', 13),
    ('X', 'Notes / Assumptions', 70),
]
for col, title, width in HEADERS:
    ex.column_dimensions[col].width = width
    c = ex[f'{col}5']
    c.value = title
    c.font = Font(name='Arial', size=9, bold=True, color='FF1F3864')
    c.fill = HDR_FILL
    c.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center')
    c.border = BORDER
ex.row_dimensions[5].height = 42

EX_FORMULAS = {
    'K': '=IF($B{r}="","",E{r}-D{r}+1)',
    'L': '=IF($B{r}="","",F{r}-MAX(C{r},D{r})+1)',
    'M': '=IF($B{r}="","",IF(G{r}=0,"",H{r}*I{r}/G{r}))',
    'N': '=IF($B{r}="","",I{r}*J{r})',
    'O': '=IF($B{r}="","",N{r}-M{r})',
    'P': '=IF($B{r}="","",IF(O{r}>0,ROUND(\'INVESTOR DATA\'!$Q$1*O{r}*(L{r}/K{r}),2),0))',
    'Q': '=IF($B{r}="","",ROUND(N{r}-P{r},2))',
    'R': '=IF($B{r}="","",G{r}-I{r})',
    'S': '=IF($B{r}="","",H{r}-M{r})',
    'T': '=IF($B{r}="","",IF(G{r}=0,"",H{r}/G{r}))',
    'U': '=IF($B{r}="","",IF(G{r}=0,"",IF(R{r}=0,"n/a (full exit)",S{r}/R{r})))',
    'W': '=IF($B{r}="","",IF(V{r}="","",V{r}-Q{r}))',
    'A': '=IF($B{r}="","",ROW()-5)',
}
FMTS = {'A': '0', 'K': '0', 'L': '0', 'J': '0.000', 'T': '0.0000', 'U': '0.0000'}
INPUT_COLS = ('C', 'F', 'G', 'H', 'I', 'J', 'V')

EVENTS = [
    dict(row=6, name='Pranjila Thapa — full exit (501 sh)',
         entry=datetime.datetime(2026, 7, 17), exit=datetime.datetime(2026, 7, 17),
         S=501.0, W=501.0 * 8.86, k=501.0, nav=8.86, cash=4441.31,
         note='Entry predates the period → d is counted from the period start 2026-07-17 (spec). W assumed '
              '= 501 × 8.86 (bought out at watermark-per-share 8.86) → P_k = 0 → no fee. Recorded ACCOUNTS '
              'debit (D3) is Rs 2.45 ABOVE the computed value 4,438.86 — implies ≈501.28 sh or NAV 8.8650. CONFIRM.'),
    dict(row=7, name='Chirag GC — partial exit (4,515 of 4,965.02 sh)',
         entry=datetime.datetime(2026, 1, 3), exit=datetime.datetime(2026, 7, 17),
         S=4965.02, W=4965.02 * 8.86, k=4515.0, nav=8.86, cash=40002.90,
         note='Left-out shares per the ACCOUNTS note: 450.02 → S = 4,515 + 450.02. W derived from his '
              'remaining 450.02 sh carrying W 3,987.17 → watermark-per-share 8.86 → W = 4,965.02 × 8.86. '
              'P_k = 0 → payout matches ACCOUNTS (D4) exactly. INVESTOR DATA row 87 now shows 449.77 sh '
              '(Δ 0.25 vs 450.02). CONFIRM.'),
    dict(row=8, name='Shubhechchha Dallakoti — full exit (1,000.47 sh)',
         entry=datetime.datetime(2026, 7, 17), exit=datetime.datetime(2026, 7, 31),
         S=1000.47, W=10000.0, k=1000.47, nav=9.01, cash=9003.00,
         note='Entry predates the period → d = 15 (17-31 Jul incl.). W assumed = 10,000 (1,000.47 sh @ 9.98 '
              'cohort watermark). P_k = 9,014.23 − 10,000 < 0 → no fee due. Recorded ACCOUNTS debit (D10) is '
              'Rs 11.23 BELOW the computed gross value 9,014.23 (implies exit NAV ≈ 9.00; the KGF chart shows '
              '8.73-8.98 around 31 Jul). CONFIRM.'),
]

for ev in EVENTS:
    r = ev['row']
    ex[f'B{r}'] = ev['name']
    ex[f'C{r}'] = ev['entry']
    ex[f'D{r}'] = "='INVESTOR DATA'!$J$1"
    ex[f'E{r}'] = "='INVESTOR DATA'!$O$1"
    ex[f'F{r}'] = ev['exit']
    ex[f'G{r}'] = ev['S']
    ex[f'H{r}'] = ev['W']
    ex[f'I{r}'] = ev['k']
    ex[f'J{r}'] = ev['nav']
    ex[f'V{r}'] = ev['cash']
    ex[f'X{r}'] = ev['note']

for r in range(6, 17):
    for col, tpl in EX_FORMULAS.items():
        cell = ex[f'{col}{r}']
        cell.value = tpl.format(r=r)
        cell.number_format = FMTS.get(col, '#,##0.00')
        cell.font = Font(name='Arial', size=10, bold=col in ('P', 'Q'))
        cell.border = BORDER
        cell.alignment = Alignment(horizontal='right')
    for col in INPUT_COLS:
        cell = ex[f'{col}{r}']
        if cell.value is None:
            cell.value = None
        cell.fill = INPUT_FILL
        cell.border = BORDER
        cell.alignment = Alignment(horizontal='right')
    for col in ('B', 'X'):
        cell = ex[f'{col}{r}']
        cell.font = Font(name='Arial', size=10)
        cell.border = BORDER
        cell.alignment = Alignment(horizontal='left', vertical='center', wrap_text=(col == 'X'))
    for col in ('C', 'D', 'E', 'F'):
        ex[f'{col}{r}'].number_format = 'dd mmm yyyy'
        ex[f'{col}{r}'].alignment = Alignment(horizontal='center')
    ex[f'B{r}'].alignment = Alignment(horizontal='left', vertical='center', wrap_text=True)
    ex.row_dimensions[r].height = 30 if r <= 8 else 16

ex.freeze_panes = 'C6'

# ---- summary / reconciliation block ------------------------------------------
ex['B18'] = 'SUMMARY — RECONCILIATION WITH ACCOUNTS'
ex['B18'].font = Font(name='Arial', size=12, bold=True, color='FFFFFFFF')
ex['B18'].fill = ORANGE2_FILL
ex['B18'].alignment = Alignment(vertical='center')
ex.row_dimensions[18].height = 20

def sumrow(r, label, formula, fmt='#,##0.00', bold=False):
    c = ex.cell(row=r, column=2, value=label)
    c.font = Font(name='Arial', size=10, bold=bold)
    v = ex.cell(row=r, column=6, value=formula)
    v.number_format = fmt
    v.font = Font(name='Arial', size=10, bold=True)
    v.alignment = Alignment(horizontal='left')

sumrow(19, 'Total prorated performance fee collected at exits (col P):', '=SUM(P6:P16)', bold=True)
sumrow(20, 'Total net payouts to investors (col Q):', '=SUM(Q6:Q16)', bold=True)
sumrow(21, 'Recorded ACCOUNTS investor-withdrawal debits (D3 + D4 + D10):', '=ACCOUNTS!D3+ACCOUNTS!D4+ACCOUNTS!D10')
sumrow(22, 'Δ (recorded − computed payout):', '=F21-F20', bold=True)
ex['G22'] = '← itemised per event in column W; non-zero Δ = data to confirm, not an error of the method'
ex['G22'].font = Font(name='Arial', size=9, italic=True, color='FF7F7F7F')

ex['B24'] = 'Notes'
ex['B24'].font = Font(name='Arial', size=10, bold=True)
ex['B25'] = ('Events 1-3 are the historical withdrawals already booked in ACCOUNTS rows 3, 4 and 10 '
             '(17/07/2026 Pranjila Thapa, 17/07/2026 Chirag GC, 31/07/2026 Shubhechchha Dallakoti). '
             'Watermark inputs for exited investors are derived/assumed — see column X per event.')
ex['B25'].font = Font(name='Arial', size=10, color='FF595959')
ex['B26'] = ('To record a new exit: fill the yellow input cells (name, entry date, exit date, S, W, k, '
             'N_exit, ACCOUNTS cash); every other column computes automatically. k = S for a full exit, '
             'k < S for a partial exit. Fee rate and period dates follow INVESTOR DATA row 1.')
ex['B26'].font = Font(name='Arial', size=10, color='FF595959')

# ============================================================================
# Save
# ============================================================================
wb.properties.creator = 'Z.ai'
wb.save(OUT)
print('saved:', OUT)

# quick structural echo
wb2 = load_workbook(OUT)
print('sheets:', wb2.sheetnames)
idw = wb2['INVESTOR DATA']
print('I1/J1/T1:', idw['I1'].value, '|', idw['J1'].value, '|', idw['T1'].value)
print('M2:', idw['M2'].value)
print('B58:', idw['B58'].value, ' B87:', idw['B87'].value)
print('R3:', idw['R3'].value)
print('T98:', idw['T98'].value, ' U98:', idw['U98'].value, ' W98:', idw['W98'].value)
print('G11:', wb2['KGF 2.2 DASHBOARD']['G11'].value, ' F71:', wb2['KGF 2.2 DASHBOARD']['F71'].value)
print('charts on KGF Chart:', len(wb2['KGF Chart']._charts),
      ' images on dashboard:', len(wb2['KGF 2.2 DASHBOARD']._images))
