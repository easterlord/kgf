// ============================================================================
// KGF FY 83/84 — PERFORMANCE FEE ENGINE (pure functions — spec-exact)
//
// Source of truth: "KGF Performance Fee maths and process" (Dec 10, 2026) and
// the Performance_Fee_NAV_Calculation_Corrected.xlsx workbook. KGF charges 15%
// of each investor's OWN profit above their own high-water mark. The fee is
// settled at year-end (Step 3 — NO time proration) or on the day an investor
// exits (Step 4 — WITH inclusive calendar-day proration d ÷ D).
//
//   Step 1  Entry & top-ups   S = Amount ÷ N_entry          W = Amount
//                             top-up: +TopUp÷N_topup shares, +TopUp to W
//   Step 2  During the year   V = S × N                     P = V − W
//                             (no fee day-to-day; above water only when P>0)
//   Step 3  Year-end          F = ROUND(r × max(0, P), 2)   ← NO d/D factor
//                             C = F ÷ N (from the ROUNDED fee)
//                             S_new = S − C                 W_new = max(W, V − F)
//   Step 4  Exit mid-year     d = Exit − max(Entry, PeriodStart) + 1
//                             D = PeriodEnd − PeriodStart + 1 (365 / 366)
//                             Full:    F = ROUND(r × max(0, V−W) × d/D, 2)
//                             Partial: W_k = W × k/S; P_k = k×N − W_k;
//                                      F = ROUND(r × max(0, P_k) × d/D, 2)
//                             Payout = V − F; remaining W = W − W_k
//
// ROUNDING (spec: "Round fees and payouts to 2 decimals (paisa)"): every fee
// and payout goes through roundPaisa() — Excel-style ROUND, half AWAY FROM
// ZERO, float-representation-safe (327.605 stores as 327.60499999… and must
// still round UP to 327.61). Cancelled shares are ALWAYS derived from the
// rounded fee, never the raw product.
//
// The fee on one investor never touches another investor's shares and never
// moves the fund's NAV (only fee-payer shares are cancelled — fund NAV is
// identical before and after a crystallization).
// ============================================================================

import { round6 } from './format'

/** Performance fee rate r — 15% of each investor's profit above watermark. */
export const KGF_PERFORMANCE_FEE_RATE = 0.15

/**
 * FEATURE — the DEFAULT performance fee rate in percent. The admin can change
 * it from the Dashboard (settings.performanceFeeRatePct, e.g. 20%); every
 * runtime calculation reads the setting and falls back to this constant.
 */
export const KGF_DEFAULT_PERFORMANCE_FEE_RATE_PCT = 15

/** Effective rate (%) from settings — the editable value, defaulting to 15. */
export function effectivePerformanceFeeRatePct(
  settings?: { performanceFeeRatePct?: number } | null
): number {
  const n = Number(settings?.performanceFeeRatePct)
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : KGF_DEFAULT_PERFORMANCE_FEE_RATE_PCT
}

/** FY 83/84 opening NAV/share (2026-07-16 close — workbook "NAV FY 83/84 START"). */
export const KGF_FY8384_OPENING_NAV = 8.86

/** Latest valuation (2026-08-10, KGF Chart): Rs 8.97 displayed / 8.966388753 exact. */
export const KGF_LATEST_NAV = 8.966388753
export const KGF_LATEST_NAV_DATE = '2026-08-10'

export interface KgfPeriod {
  /** Inclusive ISO start date (day after the previous crystallization). */
  start: string
  /** Inclusive ISO crystallization date. */
  end: string
  /** Display label. */
  label: string
}

/** FY 2083/84 — 17 Jul 2026 → 16 Jul 2027. No 29 February → D = 365. */
export const KGF_PERIOD_FY2083_84: KgfPeriod = {
  start: '2026-07-17',
  end: '2027-07-16',
  label: 'FY 2083/84',
}

/**
 * FY 2084/85 — 17 Jul 2027 → 16 Jul 2028. Contains 29 Feb 2028 → D = 366.
 * Using 365 by mistake would overstate Example 4's fee (564.66 vs 563.11).
 */
export const KGF_PERIOD_FY2084_85: KgfPeriod = {
  start: '2027-07-17',
  end: '2028-07-16',
  label: 'FY 2084/85',
}

/** Current active period (FY 2083/84) and the next one, for UI display. */
export const KGF_CURRENT_PERIOD = KGF_PERIOD_FY2083_84
export const KGF_NEXT_PERIOD = KGF_PERIOD_FY2084_85

// ---------------------------------------------------------------------------
// Rounding primitives
// ---------------------------------------------------------------------------

/**
 * Excel-style ROUND(x, 2) — half AWAY FROM ZERO, guarded against binary float
 * representation (327.605 lives as 327.60499999999996). The 1e-6 nudge (in the
 * ×100 paisa domain) only flips values that are within representation noise of
 * an exact half-penny; genuine values further away are untouched.
 */
export function roundPaisa(x: number): number {
  if (!Number.isFinite(x)) return x
  const neg = x < 0
  const abs = Math.abs(x) * 100
  const r = Math.round(abs + 1e-6) / 100
  return neg ? -r : r
}

/** Exact paisa (integer cents) of a 2dp amount — Math.round on the ×100 domain. */
function toPaisa(x: number): number {
  return Math.round(x * 100)
}

/**
 * ★ Fee in rupees: F = ROUND(rate × max(0, P), 2) — Excel semantics, computed
 * from the RAW profit exactly like the workbook (fee column R = O × Q1 with O
 * unrounded: V and P are "simply tracked" — only the FEE and PAYOUT are
 * rounded to paisa, per the spec's rounding rule). roundPaisa is half AWAY
 * FROM ZERO with a float-representation nudge, so exact half-penny products
 * (0.15 × 218.50 = 32.775) round UP as Excel does.
 */
function feeFromRawProfit(rawProfit: number, ratePct: number): number {
  if (!Number.isFinite(rawProfit) || rawProfit <= 0) return 0
  return roundPaisa((ratePct / 100) * rawProfit)
}

// ---------------------------------------------------------------------------
// Date helpers (strict ISO — a non-ISO entry date can never produce a fee)
// ---------------------------------------------------------------------------

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Parse a strict ISO yyyy-mm-dd string to UTC midnight; null when unusable. */
export function isoDay(dateIso: string): Date | null {
  if (!dateIso || !ISO_DATE_RE.test(dateIso)) return null
  const d = new Date(`${dateIso}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Whole days from `a` to `b` (b − a); null when either date is unusable. */
export function isoDayDiff(aIso: string, bIso: string): number | null {
  const a = isoDay(aIso)
  const b = isoDay(bIso)
  if (!a || !b) return null
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

/**
 * STEP 4 — inclusive days held inside the CURRENT period:
 *   d = Exit − max(Entry, PeriodStart) + 1
 * From year 2 onward the caller passes the current period's start (the day
 * after the last crystallization), NOT the original entry date. An exit on the
 * crystallization date itself gives d = D (d ÷ D = 1).
 * Returns null when the exit date or the period start is unusable.
 */
export function inclusiveDaysHeld(
  entryDateIso: string,
  exitDateIso: string,
  periodStartIso: string
): number | null {
  const exit = isoDay(exitDateIso)
  const start = isoDay(periodStartIso)
  if (!exit || !start) return null
  const entry = isoDay(entryDateIso)
  // Unparseable / pre-period entry dates count from the period start (spec:
  // days are counted from the start of the current period, never earlier).
  const from =
    entry && entry.getTime() > start.getTime() ? entry.getTime() : start.getTime()
  const diff = Math.round((exit.getTime() - from) / 86_400_000) + 1
  return diff > 0 ? diff : 0
}

/** STEP 5 — calendar days in a period: D = End − Start + 1 (365, or 366 leap). */
export function calendarDaysInPeriod(period: KgfPeriod): number | null {
  const diff = isoDayDiff(period.start, period.end)
  return diff === null ? null : diff + 1
}

/**
 * The KGF period that CONTAINS `dateIso` (start ≤ date ≤ end). Returns the
 * current period for dates before it (the fund's first period) — exits can
 // never predate the fund. Returns null only for dates past the next period's
 * end (future fiscal years are not defined yet).
 */
export function periodForDate(dateIso: string): KgfPeriod | null {
  const t = isoDay(dateIso)?.getTime()
  if (t === undefined || t === null) return null
  if (t <= isoDay(KGF_PERIOD_FY2083_84.end)!.getTime()) return KGF_PERIOD_FY2083_84
  if (t <= isoDay(KGF_PERIOD_FY2084_85.end)!.getTime()) return KGF_PERIOD_FY2084_85
  return null
}

// ---------------------------------------------------------------------------
// STEP 1 — Entry & top-ups
// ---------------------------------------------------------------------------

/** Step 1: shares issued at entry = Amount ÷ N_entry (6dp site convention). */
export function entryShares(amount: number, entryNav: number): number {
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(entryNav) || entryNav <= 0) {
    return 0
  }
  return round6(amount / entryNav)
}

/** Step 1 top-up: adds TopUp ÷ N_topup shares AND TopUp to the watermark. */
export function topUpDelta(topUpAmount: number, navAtTopUp: number): {
  shares: number
  watermark: number
} {
  if (!Number.isFinite(topUpAmount) || topUpAmount <= 0) return { shares: 0, watermark: 0 }
  const nav = Number(navAtTopUp)
  return {
    shares: nav > 0 ? round6(topUpAmount / nav) : 0,
    watermark: roundPaisa(topUpAmount),
  }
}

// ---------------------------------------------------------------------------
// STEP 2 — During the year (display helpers; no fee accrues day-to-day)
// ---------------------------------------------------------------------------

/** Step 2: current value V = S × N, rounded to paisa. */
export function positionValue(shares: number, nav: number): number {
  if (!Number.isFinite(shares) || !Number.isFinite(nav) || shares <= 0 || nav <= 0) return 0
  return roundPaisa(shares * nav)
}

/** Step 2: profit above the investor's own high-water mark P = V − W. */
export function profitAboveWatermark(value: number, watermark: number): number {
  return roundPaisa(value - watermark)
}

// ---------------------------------------------------------------------------
// STEP 3 — Year-end crystallization (NO d/D time proration)
// ---------------------------------------------------------------------------

export interface CrystallizationInput {
  /** Shares held S. */
  shares: number
  /** High-water mark W (Rs, 2dp). */
  watermark: number
  /** Closing NAV/share N (e.g. 10.00). */
  nav: number
  /** Fee rate as a percent (15 for 15%). Defaults to the KGF rate. */
  ratePct?: number
}

export interface CrystallizationResult {
  /** V = round2(S × N). */
  value: number
  /** P = V − W. */
  profit: number
  /** F = ROUND(r × max(0, P), 2) — paisa-exact. */
  fee: number
  /** C = F ÷ N — derived from the ROUNDED fee (full precision; display 4dp). */
  cancelledShares: number
  /** S_new = S − C (6dp). */
  sharesAfter: number
  /** W_new = max(W, V − F) — the watermark never moves down. */
  watermarkAfter: number
  /** true when the investor paid a fee (P > 0). */
  eligible: boolean
}

/**
 * Step 3 — year-end crystallization at the closing NAV. The fee is the FULL
 * 15% of profit: there is NO time factor, because profit already reflects how
 * long the money was invested. Investors in loss pay F = 0 and KEEP their old
 * watermark (so a year-1 loss must be recovered before any fee is due — spec
 * Example 6). The entry date is never reset: it stays as a historical record.
 *
 * Like the workbook, the fee is computed from the RAW (unrounded) profit
 * V − W; only the fee, the payout-equivalent and the watermark are rounded to
 * paisa. This reproduces the workbook fund totals exactly (Rs 3,201.81 at
 * closing NAV 10.00).
 */
export function crystallizeYearEnd(input: CrystallizationInput): CrystallizationResult {
  const { shares, watermark, nav } = input
  const ratePct = Number.isFinite(input.ratePct) ? Number(input.ratePct) : KGF_PERFORMANCE_FEE_RATE * 100
  const rawValue = shares * nav
  const rawProfit = rawValue - watermark
  const fee = feeFromRawProfit(rawProfit, ratePct)
  const value = roundPaisa(rawValue)
  const profit = roundPaisa(rawProfit)
  const cancelledShares = nav > 0 ? fee / nav : 0
  const sharesAfter = round6(shares - cancelledShares)
  const watermarkAfter = roundPaisa(Math.max(watermark, rawValue - fee))
  return {
    value,
    profit,
    fee,
    cancelledShares,
    sharesAfter,
    watermarkAfter,
    eligible: fee > 0,
  }
}

// ---------------------------------------------------------------------------
// STEP 4 — Mid-year full & partial exits (WITH d ÷ D proration)
// ---------------------------------------------------------------------------

export interface ExitFeeInput {
  /** Shares currently held S. */
  shares: number
  /** Current high-water mark W (Rs, 2dp). */
  watermark: number
  /** Shares being redeemed k (k = S → full exit). */
  redeemShares: number
  /** NAV/share on the exit day N_exit. */
  navExit: number
  /** Investor's entry date (historical record — never reset by a fee). */
  entryDate: string
  /** Exit date. */
  exitDate: string
  /** The period the exit happens in. Defaults to the period containing exitDate. */
  period?: KgfPeriod
  /** Fee rate as a percent (15). Defaults to the KGF rate. */
  ratePct?: number
}

export interface ExitFeeResult {
  /** Full exit when k ≥ S. */
  isFullExit: boolean
  /** Inclusive days held in the current period d. */
  daysHeld: number
  /** Calendar days in the period D (365 / 366). */
  daysInPeriod: number
  /** Value of the redeemed slice: full V = S×N_exit, partial V_k = k×N_exit (2dp). */
  value: number
  /** Watermark carried by the redeemed slice W = W (full) or W_k = W × k/S (2dp). */
  watermarkSlice: number
  /**
   * EXACT watermark released by this redemption (W × k/S at full float
   * precision — the spec's "watermark per share is unchanged" holds only
   * against the unrounded slice). Journal rows store this as watermarkDelta;
   * `watermarkSlice` above is its 2dp display value.
   */
  watermarkReleased: number
  /** Profit of the slice P (full) or P_k = V_k − W_k (2dp). */
  profit: number
  /** F = ROUND(r × max(0, P) × d/D, 2) — paisa-exact; 0 when unparseable dates. */
  fee: number
  /** Proration factor d ÷ D applied (1 when d/D ≥ 1, e.g. exit at year-end). */
  proration: number
  /** Payout = V − F (2dp). */
  payout: number
  /** Remaining shares S − k (6dp; 0 on full exit). */
  remainingShares: number
  /** Remaining watermark W − W_k (2dp; 0 on full exit — per-share unchanged). */
  remainingWatermark: number
  /** d/D could not be computed (bad dates) — the app refuses to guess: F = 0. */
  dateUnusable: boolean
}

/**
 * Step 4 — the fee on exit is 15% PER YEAR scaled by the share of the period
 * the investor actually held: F = ROUND(r × max(0, P) × d ÷ D, 2). Works for
 * BOTH full exits (k = S) and partial exits (k < S — the redeemed shares take
 * their share W_k = W × k/S of the watermark with them, so the watermark per
 * share stays unchanged). A fee is charged only ONCE per period per investor —
 * either at exit or at year-end, never both.
 */
export function planExitFee(input: ExitFeeInput): ExitFeeResult {
  const { shares, watermark, redeemShares, navExit, entryDate, exitDate } = input
  const ratePct = Number.isFinite(input.ratePct) ? Number(input.ratePct) : KGF_PERFORMANCE_FEE_RATE * 100
  const k = Math.min(Math.max(redeemShares, 0), shares)
  const isFullExit = shares > 0 && k >= shares - 1e-9
  const period = input.period ?? periodForDate(exitDate) ?? KGF_PERIOD_FY2083_84

  const daysHeld = inclusiveDaysHeld(entryDate, exitDate, period.start)
  const daysInPeriod = calendarDaysInPeriod(period) ?? 365
  const dateUnusable = daysHeld === null

  // RAW slice value / watermark / profit — only the FEE and PAYOUT are rounded
  // (spec rounding rule; the workbook tracks V and P at full precision).
  const rawValue = k * navExit
  const rawWatermarkSlice = isFullExit ? watermark : (watermark * k) / shares
  const rawProfit = rawValue - rawWatermarkSlice

  // Proration d ÷ D — capped at 1. An exit ON the crystallization date is a
  // year-end settlement: it uses d ÷ D = 1 (the year-end fee has NO time
  // factor — profit already reflects how long the money was invested), even
  // for an investor who entered mid-period.
  const isCrystallizationExit = exitDate >= period.end
  const proration = dateUnusable
    ? 0
    : isCrystallizationExit
      ? 1
      : Math.min(daysHeld! / daysInPeriod, 1)

  // F = ROUND(r × max(0, P) × d/D, 2). The prorated profit can land on an
  // exact half-penny in decimal, so roundPaisa (half AWAY FROM ZERO, float-
  // safe) is required here — Math.round alone would round 327.605 down.
  const fee = dateUnusable
    ? 0
    : roundPaisa((ratePct / 100) * Math.max(0, rawProfit) * proration)

  const payout = dateUnusable ? roundPaisa(rawValue) : roundPaisa(rawValue - fee)
  const value = roundPaisa(rawValue)
  const watermarkSlice = roundPaisa(rawWatermarkSlice)
  const profit = roundPaisa(rawProfit)
  const remainingShares = round6(shares - k)
  const remainingWatermark = isFullExit ? 0 : roundPaisa(watermark - rawWatermarkSlice)

  return {
    isFullExit,
    daysHeld: daysHeld ?? 0,
    daysInPeriod,
    value,
    watermarkSlice,
    watermarkReleased: rawWatermarkSlice,
    profit,
    fee,
    proration,
    payout,
    remainingShares,
    remainingWatermark,
    dateUnusable,
  }
}

// ---------------------------------------------------------------------------
// Fund-level projection (workbook fund totals at a closing NAV)
// ---------------------------------------------------------------------------

export interface CrystallizationRow {
  name: string
  shares: number
  watermark: number
  value: number
  profit: number
  fee: number
  cancelledShares: number
  sharesAfter: number
  watermarkAfter: number
}

export interface CrystallizationProjection {
  rows: CrystallizationRow[]
  /** Investors with F > 0. */
  eligibleCount: number
  /** Σ of the rounded fees (paisa-exact sum). */
  totalFee: number
  /** Σ of cancelled shares derived from the rounded fees. */
  totalCancelledShares: number
  /** Shares outstanding after all cancellations. */
  totalSharesAfter: number
  /** NAV/share after crystallization — unchanged (fund NAV never moves). */
  navAfter: number
}

/**
 * Projects the Step 3 crystallization over a whole registry at a closing NAV
 * (the workbook's INVESTOR DATA at NAV 10.00: 53 of 85 investors eligible,
 * Rs 3,201.81 total fee, 320.18 cancelled shares, NAV still 10.00).
 */
export function projectCrystallization(
  investors: { name: string; shares: number; watermark: number }[],
  closingNav: number,
  ratePct?: number
): CrystallizationProjection {
  const rows: CrystallizationRow[] = []
  let eligibleCount = 0
  let totalFeePaisa = 0
  let totalCancelledShares = 0
  let totalShares = 0

  for (const inv of investors) {
    const res = crystallizeYearEnd({
      shares: inv.shares,
      watermark: inv.watermark,
      nav: closingNav,
      ratePct,
    })
    totalShares += inv.shares
    if (res.eligible) eligibleCount += 1
    totalFeePaisa += toPaisa(res.fee)
    totalCancelledShares += res.cancelledShares
    rows.push({
      name: inv.name,
      shares: inv.shares,
      watermark: inv.watermark,
      value: res.value,
      profit: res.profit,
      fee: res.fee,
      cancelledShares: res.cancelledShares,
      sharesAfter: res.sharesAfter,
      watermarkAfter: res.watermarkAfter,
    })
  }

  const totalFee = totalFeePaisa / 100
  const totalSharesAfter = round6(totalShares - totalCancelledShares)
  // The cancelled shares carry exactly their value (ΣC × N = ΣF) out of the
  // fund, so NAV/share after = (NAV_before − ΣF) ÷ shares_after = N exactly —
  // charging one investor never dilutes another investor's NAV.
  const navBefore = roundPaisa(totalShares * closingNav)
  return {
    rows,
    eligibleCount,
    totalFee,
    totalCancelledShares,
    totalSharesAfter,
    navAfter:
      totalSharesAfter > 1e-9 ? roundPaisa((navBefore - totalFee) / totalSharesAfter) : 0,
  }
}
