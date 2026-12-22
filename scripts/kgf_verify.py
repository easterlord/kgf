#!/usr/bin/env python3
"""Verify computed values from the LO-recalced throwaway copy vs the Python model."""
from openpyxl import load_workbook

V = '/tmp/kgf_verify_copy.xlsx'
wb = load_workbook(V, data_only=True)
idw = wb['INVESTOR DATA']
dash = wb['KGF 2.2 DASHBOARD']
ex = wb['EXITS & REDEMPTIONS']

ok = True
def chk(label, got, want, tol=0.005):
    global ok
    good = (got is not None) and abs(got - want) <= tol
    if not good:
        ok = False
    print(f"  {'PASS' if good else 'FAIL'}  {label}: got={got!r} want≈{want}")

print('=== INVESTOR DATA totals (row 98) ===')
chk('B98 investor count', idw['B98'].value, 85, 0)
chk('I98 total shares', idw['I98'].value, 175215.4912, 0.001)
chk('J98 total watermark', idw['J98'].value, 1745259.65, 0.001)
chk('R98 total fee (rounded per investor)', idw['R98'].value, 3201.81, 0.005)
chk('S98 total new portfolio', idw['S98'].value, 1748953.12, 0.01)
chk('T98 total new watermark', idw['T98'].value, 1763403.3194, 0.01)
chk('U98 total deduction', idw['U98'].value, 320.181, 0.005)
chk('V98 total new shares', idw['V98'].value, 174895.3102, 0.005)
chk('W98 watermark in NAV (T98/V98)', idw['W98'].value, 10.082622, 0.0005)
chk('T105 new NAV (S98/V98)', idw['T105'].value, 10.0000001, 0.0005)

print('=== INVESTOR DATA spot rows ===')
chk('I3 shares (AAGYA)', idw['I3'].value, 14614.086813185068 / 9.98, 0.0001)
chk('M3 days held (row 3, Jul 17)', idw['M3'].value, 365, 0)
chk('M7 days held (Sep 6, inclusive)', idw['M7'].value, 314, 0)
chk('M33 days held (Aug 16, inclusive of both days)', idw['M33'].value, 335, 0)
chk('M85 days held (Jan 1 2026 → from period start)', idw['M85'].value, 365, 0)
chk('N3 closing value', idw['N3'].value, 1464.337356030568 * 10, 0.001)
chk('O3 profit', idw['O3'].value, 14643.37356030568 - 15000, 0.001)
chk('Q3 eligibility (loss row)', 1 if idw['Q3'].value == 'Not Eligible' else 0, 1, 0)
chk('R3 fee (loss → 0)', idw['R3'].value, 0, 0)
chk('T3 watermark kept (15000)', idw['T3'].value, 15000, 0.001)
chk('W3 watermark in NAV', idw['W3'].value, 15000 / 1464.337356030568, 0.001)
chk('R4 fee (AASTHA 0.15×3.7286=0.56)', idw['R4'].value, 0.56, 0.005)
chk('U4 deduction (0.56/10)', idw['U4'].value, 0.056, 0.0005)
chk('R83 fee (KING\u2019S 447.99)', idw['R83'].value, 447.99, 0.005)
chk('R84 fee (Bikram T. 358.39)', idw['R84'].value, 358.39, 0.005)
chk('R86 fee (Bikram (2) 2002.14)', idw['R86'].value, 2002.14, 0.005)
chk('R85 fee (Shashwat 20.72)', idw['R85'].value, 20.72, 0.005)
chk('R88 template row (empty → blank)', 1 if idw['R88'].value in (None, '') else 0, 1, 0)
chk('I88 template row blank', 1 if idw['I88'].value in (None, '') else 0, 1, 0)
chk('B98 vs SN sequence: B87 = 85', idw['B87'].value, 85, 0)
chk('B58 = 56 (skip fixed)', idw['B58'].value, 56, 0)

print('=== Calendar Days param ===')
chk('T1 days in period', idw['T1'].value, 365, 0)

print('=== DASHBOARD ===')
chk('G11 ROI (new denominator H91)', dash['G11'].value, 0.012008, 0.00005)
# NOTE: G20/Q91/N91 depend on Google-Sheets DUMMYFUNCTION ticker cells (N91 = Z8).
# LO marks them #VALUE!; Excel/Google evaluate them from cached/live values.
# Their cached values in the DELIVERED (non-recalced) file are verified separately.
chk('F71 AI & ALGO (G52×10%)', dash['F71'].value, 157105.021, 0.01)
chk('B11 NAV unchanged', dash['B11'].value, 8.966388753, 0.0001)

print('=== EXITS & REDEMPTIONS ===')
chk('T1..: period days D (row 6)', ex['K6'].value, 365, 0)
chk('days held Pranjila (d)', ex['L6'].value, 1, 0)
chk('days held Chirag (entry 3 Jan → from period start)', ex['L7'].value, 1, 0)
chk('days held Shubhechchha (17→31 Jul)', ex['L8'].value, 15, 0)
chk('W_k Pranjila', ex['M6'].value, 4438.86, 0.005)
chk('V_k Pranjila (501×8.86)', ex['N6'].value, 4438.86, 0.005)
chk('P_k Pranjila', ex['O6'].value, 0, 0.005)
chk('F Pranjila (no profit → 0)', ex['P6'].value, 0, 0.005)
chk('payout Pranjila', ex['Q6'].value, 4438.86, 0.005)
chk('Δ Pranjila (recorded − payout)', ex['W6'].value, 2.45, 0.005)
chk('W_k Chirag (4515/4965.02 × W)', ex['M7'].value, 40002.90, 0.02)
chk('V_k Chirag (4515×8.86)', ex['N7'].value, 40002.90, 0.005)
chk('F Chirag', ex['P7'].value, 0, 0.005)
chk('payout Chirag (matches ACCOUNTS)', ex['Q7'].value, 40002.90, 0.005)
chk('remaining shares Chirag', ex['R7'].value, 450.02, 0.005)
chk('remaining watermark Chirag', ex['S7'].value, 3987.1772, 0.02)
chk('W/share before Chirag', ex['T7'].value, 8.86, 0.0005)
chk('W/share after Chirag', ex['U7'].value, 8.86, 0.001)
chk('V_k Shubhechchha (1000.47×9.01)', ex['N8'].value, 9014.2347, 0.005)
chk('P_k Shubhechchha (loss → 0 fee)', ex['O8'].value, -985.7653, 0.005)
chk('F Shubhechchha', ex['P8'].value, 0, 0.005)
chk('payout Shubhechchha', ex['Q8'].value, 9014.23, 0.005)
chk('Δ Shubhechchha', ex['W8'].value, -11.23, 0.005)
chk('template row K9 blank', 1 if ex['K9'].value in (None, '') else 0, 1, 0)
chk('template row Q16 blank', 1 if ex['Q16'].value in (None, '') else 0, 1, 0)
chk('summary: total fees at exits (P18 sum)', ex['F19'].value, 0, 0.005)
chk('summary: total payouts', ex['F20'].value, 53455.99, 0.02)
chk('summary: ACCOUNTS debits D3+D4+D10', ex['F21'].value, 53447.21, 0.005)
chk('summary: Δ (recorded − computed)', ex['F22'].value, -8.78, 0.02)

print('=== AUDIT block ===')
chk('NAV gap 9.98−9.71', idw['F112'].value, 0.27, 0.0001)
chk('row83 shares @9.71', idw['F113'].value, 100000 / 9.71, 0.001)
chk('row83 shares @9.98', idw['F114'].value, 100000 / 9.98, 0.001)
chk('share delta', idw['F115'].value, 100000 / 9.98 - 100000 / 9.71, 0.001)
chk('Bikram combined shares', idw['F119'].value, 8238.927787531528 + 13834.75949278583, 0.01)
chk('Bikram combined watermark', idw['F120'].value, 205000, 0.001)
chk('Bikram W−G row84', idw['F121'].value, 0, 0.0001)
chk('Bikram status OK', 1 if isinstance(idw['F123'].value, str) and idw['F123'].value.startswith('OK') else 0, 1, 0)
chk('Bikram implied NAV row84', idw['F124'].value, 9.7100, 0.0005)
chk('Bikram implied NAV row86', idw['F125'].value, 9.0352, 0.0005)
chk('KING\u2019S combined shares', idw['F127'].value, 9762.24867913134 + 10298.66117301751, 0.01)
chk('KING\u2019S combined watermark', idw['F128'].value, 200000, 0.001)
chk('KING\u2019S W−G row26', idw['F129'].value, 100000 - 97427.25873409492, 0.01)

print()
print('ALL VALUE CHECKS PASSED' if ok else 'SOME CHECKS FAILED')
