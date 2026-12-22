#!/usr/bin/env python3
"""Generate src/lib/nav-history.ts and src/lib/investor-registry-data.ts
directly from the KGF workbook (single source of truth, no hand typos)."""
import json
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

# ---- KGF Chart: 54 NAV valuation points ------------------------------------
chart = wb["KGF Chart"]
pts = []
for r in range(3, 57):
    a = as_date(chart.cell(row=r, column=1).value)
    b = chart.cell(row=r, column=2).value
    if a and isinstance(b, (int, float)):
        pts.append((a.isoformat(), b))
assert len(pts) == 54, f"expected 54 NAV points, got {len(pts)}"

nav_lines = ",\n".join(f"  {{ date: '{d}', nav: {v} }}" for d, v in pts)
nav_ts = f"""// ============================================================================
// KGF — historical NAV/share valuations (the workbook's "KGF Chart" sheet).
// 54 valuation points, 2026-01-05 (Rs 9.14) through 2026-08-10 (Rs 8.97).
// The admin dashboard's NAV History chart and the "latest valuation" KPI read
// from this dataset — keep it in sync with the KGF Chart sheet.
// ============================================================================

export interface NavPoint {{
  /** Valuation date (ISO yyyy-mm-dd). */
  date: string
  /** Fund NAV/share in Rs (2dp as recorded in the KGF Chart sheet). */
  nav: number
}}

/** Chronological NAV history — oldest first, exactly as in the workbook. */
export const KGF_NAV_HISTORY: NavPoint[] = [
{nav_lines},
]

/** The most recent valuation point (2026-08-10 · Rs 8.97). */
export function latestNavPoint(): NavPoint {{
  return KGF_NAV_HISTORY[KGF_NAV_HISTORY.length - 1]
}}

/** NAV/share on or before `dateIso` (null when the history starts later). */
export function navOnOrBefore(dateIso: string): NavPoint | null {{
  let found: NavPoint | null = null
  for (const p of KGF_NAV_HISTORY) {{
    if (p.date <= dateIso) found = p
    else break
  }}
  return found
}}
"""
with open("/home/z/my-project/src/lib/nav-history.ts", "w") as f:
    f.write(nav_ts)
print("nav-history.ts written:", len(pts), "points")

# ---- INVESTOR DATA: 85 registry rows ---------------------------------------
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
    j = inv.cell(row=r, column=10).value     # watermark = actual money raised
    if isinstance(j, str):
        j = g  # rows 72+ store the watermark as the formula =G<row>
    assert g and h and j, f"row {r} incomplete"
    phone_s = None
    if phone not in (None, ""):
        phone_s = str(phone).strip()
        if phone_s.endswith(".0"):
            phone_s = phone_s[:-2]

    def num(v):
        f = float(v)
        return repr(int(f)) if f == int(f) and abs(f) < 1e15 else repr(f)

    rows.append(dict(sn=int(sn), name=name,
                     phone=phone_s,
                     email=(email or None) and str(email).strip(),
                     aff=(aff or None) and str(aff).strip(),
                     date=a.isoformat() if a else None,
                     g=g, h=h, wm=j))

def esc(s):
    return s.replace("\\", "\\\\").replace("'", "\\'")

out = []
out.append("""// ============================================================================
// KGF FY 83/84 — investor registry, generated from the workbook's
// INVESTOR DATA sheet (85 investors, rows 3-87 — SN 56 was skipped in the
// source sheet, so serials run 1-86 with that historic gap preserved).
//
//   amount   = NAV-based investment amount G (cost basis: shares × entry NAV)
//   entryNav = entry NAV H (everyone joining on the same date pays that NAV)
//   wm       = WATERMARK — the actual money the investor put in (column J);
//              for legacy rows (highlighted yellow in the workbook) it differs
//              from the NAV-based amount because their share count was taken
//              from their cycle-2.1 portfolio value.
//   date     = entry date (historical record — never reset by a fee; rows
//              85-87 carry the workbook's 1-3 Jan 2026 legacy dates).
// ============================================================================

export interface RegistryRow {
  sn: number
  name: string
  phone?: string
  email?: string
  affiliation?: string
  entryDate: string
  /** NAV-based investment amount (Rs) — cost basis. */
  amount: number
  /** Entry NAV/share paid (Rs). */
  entryNav: number
  /** Watermark — the actual money raised from the investor (Rs). */
  wm: number
}

export const KGF_INVESTOR_REGISTRY: RegistryRow[] = [""")
for x in rows:
    parts = [f"sn: {x['sn']}", f"name: '{esc(x['name'])}'"]
    if x["phone"]: parts.append(f"phone: '{esc(x['phone'])}'")
    if x["email"]: parts.append(f"email: '{esc(x['email'])}'")
    if x["aff"]: parts.append(f"affiliation: '{esc(x['aff'])}'")
    parts.append(f"entryDate: '{x['date']}'")
    parts.append(f"amount: {num(x['g'])}")
    parts.append(f"entryNav: {num(x['h'])}")
    parts.append(f"wm: {num(x['wm'])}")
    out.append("  { " + ", ".join(parts) + " },")
out.append("]\n")
with open("/home/z/my-project/src/lib/investor-registry-data.ts", "w") as f:
    f.write("\n".join(out))
print("investor-registry-data.ts written:", len(rows), "rows")
