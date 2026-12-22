#!/usr/bin/env python3
"""Read cached (last-saved-by-Excel) values = the 'before' state for the change log."""
from openpyxl import load_workbook

SRC = '/home/z/my-project/upload/Performance_Fee_NAV_Calculation_Corrected.xlsx'
wb = load_workbook(SRC, data_only=True)
idws = wb['INVESTOR DATA']
dash = wb['KGF 2.2 DASHBOARD']

print('=== Cached values (before) ===')
for addr in ('M1', 'Q1', 'O1', 'B98', 'I98', 'J98', 'R98', 'S98', 'V98', 'W98', 'T98', 'T105', 'S105'):
    print(f'  INVESTOR DATA {addr}: {idws[addr].value!r}')
for addr in ('B11', 'B20', 'G52', 'G11', 'G20', 'F71', 'H91', 'Q91', 'B91', 'L11'):
    print(f'  DASHBOARD {addr}: {dash[addr].value!r}')

# per-row cached: compute totals of unrounded fee from cached O values
tot_O_elig = 0.0
n_elig = 0
for r in range(3, 88):
    o = idws.cell(row=r, column=15).value  # O
    j = idws.cell(row=r, column=10).value
    if isinstance(o, (int, float)) and o > 0:
        tot_O_elig += o
        n_elig += 1
print(f'\n  eligible investors: {n_elig}, Σ O (cached) = {tot_O_elig:.6f}')
print(f'  unrounded fee Σ 0.15*O = {0.15 * tot_O_elig:.6f}')

# Python model of the NEW formulas from raw inputs (cached values)
import datetime
M1 = 10.0
Q1 = 0.15
sumI = sumJ = sumR = sumS = sumT = sumU = sumV = 0.0
before_fee = after_fee = 0.0
rows = 0
for r in range(3, 88):
    g = idws.cell(row=r, column=7).value
    h = idws.cell(row=r, column=8).value
    j = idws.cell(row=r, column=10).value
    if not all(isinstance(x, (int, float)) for x in (g, h, j)):
        continue
    rows += 1
    i = g / h
    n = i * M1
    o = n - j
    r_fee = round(o * Q1, 2) if o > 0 else 0.0
    s = round(n - r_fee, 2)
    t = max(j, n - r_fee)
    u = r_fee / M1
    v = i - u
    sumI += i; sumJ += j; sumR += r_fee; sumS += s; sumT += t; sumU += u; sumV += v
    before_fee += (o * Q1) if o > 0 else 0.0
    after_fee += r_fee

print(f'\n=== Python model of NEW formulas (rows 3-87, n={rows}) ===')
print(f'  I98 Σ shares   = {sumI:.6f}')
print(f'  J98 Σ watermark= {sumJ:.6f}')
print(f'  R98 Σ fee NEW (rounded each) = {sumR:.6f}')
print(f'  S98 Σ new portfolio          = {sumS:.6f}')
print(f'  T98 Σ new watermark          = {sumT:.6f}')
print(f'  U98 Σ deduction              = {sumU:.6f}')
print(f'  V98 Σ new shares             = {sumV:.6f}')
print(f'  W98 = T98/V98                = {sumT / sumV:.6f}')
print(f'  T105 new NAV = S98/V98       = {sumS / sumV:.8f}')
print(f'\n  YEAR-END FEE: before (unrounded) = {before_fee:.6f}  after (2dp per investor) = {after_fee:.6f}  Δ = {after_fee - before_fee:+.6f}')
print(f'  cached R98 (old) = {idws["R98"].value}')

# dashboard: B11 = G52/B20. G52 components from cached:
print('\n=== Dashboard B11 reconstruction ===')
acc = wb['ACCOUNTS']
g38 = dash['G38'].value
i99, j99 = acc['I99'].value, acc['J99'].value
g50 = 12242.6
g52 = g38 + j99 + i99 - g50
b20 = sumI
b11 = g52 / b20
print(f'  G38={g38!r} I99={i99!r} J99={j99!r} → G52 ≈ {g52:.6f}')
print(f'  B20 = ΣI = {b20:.6f} → B11 = {b11:.8f}')
print(f'  OLD ROI (B11-H91)/B11 = {(b11 - 8.86) / b11 * 100:.4f}%   NEW ROI (B11-H91)/H91 = {(b11 - 8.86) / 8.86 * 100:.4f}%')
print(f'  AI & ALGO NEW = G52*10% = {g52 * 0.1:.4f}')

# EXITS sheet expected values (Python model)
print('\n=== EXITS model ===')
exits = [
    ('Pranjila Thapa', datetime.date(2026, 7, 17), datetime.date(2026, 7, 17), 501.0, 501 * 8.86, 501.0, 8.86, 4441.31),
    ('Chirag GC', datetime.date(2026, 1, 3), datetime.date(2026, 7, 17), 4965.02, 4965.02 * 8.86, 4515.0, 8.86, 40002.90),
    ('Shubhechchha Dallakoti', datetime.date(2026, 7, 17), datetime.date(2026, 7, 17), 1000.47, 10000.0, 1000.47, 9.01, 9003.00),
]
period_start = datetime.date(2026, 7, 17)
period_end = datetime.date(2027, 7, 16)
D = (period_end - period_start).days + 1
print(f'  D = {D}')
for name, entry, exit_, S, W, k, nav, recorded in exits:
    d = (exit_ - max(entry, period_start)).days + 1
    wk = W * k / S
    vk = k * nav
    pk = vk - wk
    f = round(0.15 * pk * d / D, 2) if pk > 0 else 0.0
    payout = round(vk - f, 2)
    print(f'  {name}: d={d} W_k={wk:.4f} V_k={vk:.4f} P_k={pk:.4f} F={f:.2f} payout={payout:.2f} recorded={recorded} Δ={recorded - payout:+.2f}')
