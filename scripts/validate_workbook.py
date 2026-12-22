#!/usr/bin/env python3
"""Validate KGF workbook numbers before implementing the website engine.

Checks (all must reproduce the spec's official numbers):
  1. 85 investors, total shares = 175,215.4912 (I98)
  2. Fund totals at closing NAV 10.00: 53 eligible, total fee 3,201.81,
     cancelled shares 320.18, post-fee NAV still 10.00
  3. ACCOUNTS ledger balances (bank / broker)
  4. NAV/share target 8.966388753 -> ROI 1.20%, Alpha 1.14%, AI&Algo 157,105.02
"""
import json
import math
from datetime import date, datetime
from openpyxl import load_workbook

PATH = "/home/z/my-project/upload/Performance_Fee_NAV_Calculation_Corrected.xlsx"
wb = load_workbook(PATH, data_only=False)

def as_date(v):
    if isinstance(v, datetime):
        return v.date()
    if isinstance(v, date):
        return v
    return None

inv = wb["INVESTOR DATA"]
rows = []
for r in range(3, 88):
    a = as_date(inv.cell(row=r, column=1).value)
    sn = inv.cell(row=r, column=2).value
    name = (inv.cell(row=r, column=3).value or "").strip()
    phone = inv.cell(row=r, column=4).value
    email = inv.cell(row=r, column=5).value
    aff = inv.cell(row=r, column=6).value
    g = inv.cell(row=r, column=7).value      # NAV-based investment amount (cost basis)
    h = inv.cell(row=r, column=8).value      # entry NAV
    j = inv.cell(row=r, column=9).value      # watermark J col? -> check below
    # columns: G=7 amount, H=8 entry NAV, I=9 shares(formula), J=10 watermark
    g = inv.cell(row=r, column=7).value
    h = inv.cell(row=r, column=8).value
    i_shares = inv.cell(row=r, column=9).value
    j_wm = inv.cell(row=r, column=10).value
    # Rows 72+ store the watermark as the formula =G<row> (watermark = amount).
    if isinstance(j_wm, str):
        j_wm = g
    rows.append(dict(r=r, sn=sn, name=name, phone=str(phone) if phone else None,
                     email=email, aff=aff, date=a.isoformat() if a else None,
                     g=g, h=h, shares=(g / h) if (g and h) else None, wm=j_wm))

print("investor rows:", len(rows))
total_shares = sum(x["shares"] for x in rows)
print("total shares  = %.4f  (target 175215.4912)" % total_shares)
total_wm = sum(x["wm"] for x in rows)
print("total watermark (funds raised J98) = %.2f" % total_wm)
total_g = sum(x["g"] for x in rows)
print("total NAV-based cost G = %.2f" % total_g)

# --- fund totals at closing NAV 10.00 --------------------------------------
CLOSING = 10.0
RATE = 0.15
fee_total = 0.0
cancelled_total = 0.0
eligible = 0
for x in rows:
    S = x["shares"]
    W = x["wm"]
    V = S * CLOSING
    P = V - W
    F = round(RATE * max(0.0, P), 2)
    if F > 0:
        eligible += 1
    fee_total += F
    cancelled_total += F / CLOSING
print("eligible =", eligible, "(target 53)")
print("total fee = %.2f (target 3201.81)" % fee_total)
print("cancelled shares = %.4f (target 320.18)" % cancelled_total)
print("post-fee NAV = %.6f (target 10.00)" % ((total_shares - cancelled_total)))
nav_after = (total_shares - cancelled_total)
# NAV after cancelling: net asset unchanged 1,571,050.19 / remaining shares
net_asset = 8.966388753 * total_shares
print("net asset = %.2f ; NAV after fee = %.6f" % (net_asset, net_asset / (total_shares - cancelled_total)))

# --- ACCOUNTS ledger --------------------------------------------------------
acc = wb["ACCOUNTS"]
bank = acc["I2"].value
broker = acc["J2"].value
for r in range(3, 99):
    d = acc.cell(row=r, column=4).value  # Debit (EBL)
    e = acc.cell(row=r, column=5).value  # Credit (EBL)
    f = acc.cell(row=r, column=6).value  # Debit (Broker)
    g = acc.cell(row=r, column=7).value  # Credit (Broker)
    if isinstance(d, (int, float)): bank -= d
    if isinstance(e, (int, float)): bank += e
    if isinstance(f, (int, float)): broker -= f
    if isinstance(g, (int, float)): broker += g
print("bank = %.2f  broker = %.2f" % (bank, broker))

mgt_remaining = 12242.6  # ACCOUNTS M18 - M32
portfolio_target = 8.966388753 * total_shares - bank - broker + mgt_remaining
print("portfolio value needed = %.2f (Kalash G38 = 1086622.00)" % portfolio_target)

roi = (8.966388753 - 8.86) / 8.86 * 100
nepse = (2600.93 - 2599.43) / 2599.43 * 100
print("ROI = %.4f%% -> %.2f%% ; NEPSE = %.4f%% -> %.2f%% ; Alpha = %.2f%%" % (roi, round(roi,2), nepse, round(nepse,2), round(round(roi,2)-round(nepse,2),2)))
print("AI & Algo = %.2f (target 157105.02)" % (0.10 * 8.966388753 * total_shares))

# --- verify the 7 worked examples against the engine semantics --------------
def r2(x): return round(x + 1e-12, 2)

# Ex1
S = 100000 / 9.71; W = 100000; V = S * 10
P = V - W; F = r2(0.15 * max(0, P)); C = F / 10
print("Ex1: S=%.4f V=%.2f P=%.2f F=%.2f C=%.4f Snew=%.4f Wnew=%.2f" % (S, V, P, F, C, S - C, max(W, V - F)))
# Ex3: entry 2026-08-16, exit 2027-01-15
d = (date(2027,1,15) - date(2026,8,16)).days + 1
S = 100000 / 9.98; V = S * 10.5; P = V - 100000
F = r2(0.15 * max(0, P) * d / 365)
print("Ex3: d=%d V=%.2f P=%.2f F=%.2f payout=%.2f" % (d, V, P, F, V - F))
# Ex4: 2027-07-17 .. 2028-03-01, D=366
d = (date(2028,3,1) - date(2027,7,17)).days + 1
V = 5000 * 11.2; P = V - 50000
F = r2(0.15 * max(0, P) * d / 366)
print("Ex4: d=%d D=366 F=%.2f payout=%.2f" % (d, F, V - F))
# Ex5: partial 1000 of 3000 @12, entry date? investor held from period start
d = (date(2027,1,15) - date(2026,7,17)).days + 1
Wk = 30000 * 1000 / 3000; Vk = 1000 * 12; Pk = Vk - Wk
F = r2(0.15 * max(0, Pk) * d / 365)
print("Ex5: d=%d Wk=%.0f Pk=%.0f F=%.2f payout=%.2f remW=%.0f" % (d, Wk, Pk, F, Vk - F, 30000 - Wk))
# Ex6: exit mid-year-2 variant: d from 2027-07-17 to 2028-01-15
d = (date(2028,1,15) - date(2027,7,17)).days + 1
P = 108000 - 100000
F = r2(0.15 * P * d / 366)
print("Ex6 midyear2: d=%d F=%.2f" % (d, F))
# Ex7: Y2: S=9863.6364 W=108500 V=118363.64
S = 9863.636363636364; V = S * 12; P = V - 108500
F = r2(0.15 * P)
print("Ex7 Y2: V=%.2f P=%.2f F=%.2f" % (V, P, F))

# --- dump the KGF Chart NAV series count -----------------------------------
chart = wb["KGF Chart"]
pts = []
for r in range(3, 57):
    a = as_date(chart.cell(row=r, column=1).value)
    b = chart.cell(row=r, column=2).value
    if a and isinstance(b, (int, float)):
        pts.append((a.isoformat(), b))
print("NAV points:", len(pts), "first:", pts[0], "last:", pts[-1])
with open("/tmp/kgf_nav_points.json", "w") as f:
    json.dump(pts, f, indent=1)

with open("/tmp/kgf_investors.json", "w") as f:
    json.dump(rows, f, indent=1, default=str)
print("dumped /tmp/kgf_investors.json and /tmp/kgf_nav_points.json")
