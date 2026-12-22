// ============================================================================
// KGF FY 83/84 — PERFORMANCE FEE regression test (run: bun scripts/performance-fee-test.ts)
//
// Verifies the spec-exact engine (src/lib/performance-fee.ts) against ALL 7
// official worked examples of "KGF Performance Fee maths and process", the
// workbook fund totals (INVESTOR DATA at closing NAV 10.00), the workbook KPIs
// (ROI / Alpha / AI & Algo / outstanding shares) and the Step 4 fee charged by
// the REAL store on mid-year exits.
//
//   Example 1  Year-end profit        F = 447.99        W_new = 102,538.62
//   Example 2  Year-end loss          F = 0             W stays 15,000
//   Example 3  Mid-year exit (365d)   d = 153  F = 327.61    payout 104,882.81
//   Example 4  Leap-year exit (366d)  d = 229  F = 563.11    payout 55,436.89
//   Example 5  Partial exit           d = 183  F = 150.41    payout 11,849.59
//   Example 6  Loss Y1 → profit Y2    F = 1,200 (not 2,700); exit variant 600.00
//   Example 7  Profit both years      Y2 fee 1,479.55 (not 2,754.55)
//   Fund totals @ NAV 10.00: 53 of 85 eligible · fee Rs 3,201.81 · cancelled 320.18
//   Workbook KPIs: NAV 8.966388753 → 8.97 · ROI 1.20% · Alpha 1.14% · AI&Algo 157,105.02
// ============================================================================

// ---- localStorage shim (must precede the store import) ---------------------
const shim = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
  key: () => null,
  get length() {
    return 0
  },
}
;(globalThis as unknown as { localStorage: unknown }).localStorage = shim

const {
  KGF_PERFORMANCE_FEE_RATE,
  KGF_CURRENT_PERIOD,
  KGF_NEXT_PERIOD,
  calendarDaysInPeriod,
  periodForDate,
  inclusiveDaysHeld,
  entryShares,
  topUpDelta,
  positionValue,
  profitAboveWatermark,
  crystallizeYearEnd,
  planExitFee,
  projectCrystallization,
  roundPaisa,
} = await import('../src/lib/performance-fee')
const { seedState } = await import('../src/lib/seeds')
const { computeFundMetrics, investorWatermark } = await import('../src/lib/metrics')
const { round6 } = await import('../src/lib/format')

let failures = 0
function check(name: string, cond: boolean, detail = '') {
  if (cond) console.log(`  ✓ ${name}`)
  else {
    failures++
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}
function eq(name: string, got: number, want: number, eps = 0.005) {
  check(name, Math.abs(got - want) < eps, `got ${got}, want ${want}`)
}
function eq4(name: string, got: number, want: number) {
  check(name, Math.abs(got - want) < 5e-5, `got ${got}, want ${want}`)
}

console.log('\n— Constants (Step 5: counting days & leap years) —')
check('fee rate r = 0.15', KGF_PERFORMANCE_FEE_RATE === 0.15)
eq('FY 2083/84 start = 2026-07-17 → D', calendarDaysInPeriod(KGF_CURRENT_PERIOD) ?? -1, 365, 0.001)
eq('FY 2084/85 (leap, 29 Feb 2028) → D', calendarDaysInPeriod(KGF_NEXT_PERIOD) ?? -1, 366, 0.001)
check('period 83/84 = 2026-07-17 → 2027-07-16', KGF_CURRENT_PERIOD.start === '2026-07-17' && KGF_CURRENT_PERIOD.end === '2027-07-16')
check('period 84/85 = 2027-07-17 → 2028-07-16', KGF_NEXT_PERIOD.start === '2027-07-17' && KGF_NEXT_PERIOD.end === '2028-07-16')
check('2026-12-01 falls in FY 83/84', periodForDate('2026-12-01') === KGF_CURRENT_PERIOD)
check('2028-03-01 falls in FY 84/85', periodForDate('2028-03-01') === KGF_NEXT_PERIOD)
eq('d: 2026-08-16 → 2027-01-15', inclusiveDaysHeld('2026-08-16', '2027-01-15', '2026-07-17') ?? -1, 153, 0.001)
eq('d: pre-period entry counts from period start', inclusiveDaysHeld('2026-01-01', '2027-01-15', '2026-07-17') ?? -1, 183, 0.001)
eq('d: pre-period exit ON crystallization date = D', inclusiveDaysHeld('2026-01-01', '2027-07-16', '2026-07-17') ?? -1, 365, 0.001)
{
  // An exit ON the crystallization date is a year-end settlement: d ÷ D = 1
  // (full 15%, no time factor) even for a mid-period entrant (d = 335).
  const r = planExitFee({
    shares: 10000, watermark: 100000, redeemShares: 10000,
    navExit: 11.0, entryDate: '2026-08-16', exitDate: '2027-07-16',
  })
  eq('exit ON crystallization date → d still = 335 by formula', r.daysHeld, 335, 0.001)
  eq('exit ON crystallization date → proration forced to 1', r.proration, 1, 1e-9)
  eq('exit ON crystallization date → FULL 15% fee (no proration)', r.fee, Math.round(0.15 * 10000 * 100) / 100, 0.001)
}

console.log('\n— Rounding primitives —')
eq('roundPaisa(327.605) half AWAY FROM ZERO', roundPaisa(327.605), 327.61, 0.001)
eq('roundPaisa(32.775) half AWAY FROM ZERO', roundPaisa(32.775), 32.78, 0.001)
eq('roundPaisa(2.6749999) stays below', roundPaisa(2.6749999), 2.67, 0.001)
eq('roundPaisa(-327.605) mirrored', roundPaisa(-327.605), -327.61, 0.001)

console.log('\n— Step 1: entry & top-ups —')
eq('S = 100000 ÷ 9.71 (Ex1)', entryShares(100000, 9.71), 10298.6612, 5e-4)
eq('S = 100000 ÷ 9.98 (Ex3)', entryShares(100000, 9.98), 10020.0401, 5e-4)
const tu = topUpDelta(5000, 9.5)
eq('top-up shares', tu.shares, 526.315789, 5e-6)
eq('top-up adds to watermark', tu.watermark, 5000, 0.001)

console.log('\n— Step 2: during the year —')
eq('V = S × N', positionValue(10298.6612, 10), 102986.61, 0.001)
eq('P = V − W', profitAboveWatermark(102986.61, 100000), 2986.61, 0.001)
eq('loss P', profitAboveWatermark(14643.37, 15000), -356.63, 0.001)

console.log('\n— Example 1: year-end profit —')
{
  const S = entryShares(100000, 9.71)
  const r = crystallizeYearEnd({ shares: S, watermark: 100000, nav: 10.0 })
  eq('V', r.value, 102986.61)
  eq('P', r.profit, 2986.61)
  eq('F = ROUND(15% × P, 2)', r.fee, 447.99)
  eq4('C = F ÷ N (from the ROUNDED fee)', r.cancelledShares, 44.799)
  eq4('S_new', r.sharesAfter, 10253.8622)
  eq('W_new = max(W, V − F) — never down', r.watermarkAfter, 102538.62)
  check('eligible', r.eligible)
}

console.log('\n— Example 2: year-end loss —')
{
  const S = round6(14614.086813185068 / 9.98) // workbook row 3 (AAGYA NEUPANE)
  const r = crystallizeYearEnd({ shares: S, watermark: 15000, nav: 10.0 })
  eq('V', r.value, 14643.37)
  eq('P', r.profit, -356.63)
  eq('F = 0 (no profit, no fee)', r.fee, 0, 0.0001)
  eq4('shares unchanged', r.sharesAfter, S)
  eq('watermark STAYS 15,000 (not 14,643.37)', r.watermarkAfter, 15000)
  check('not eligible', !r.eligible)
}

console.log('\n— Example 3: mid-year exit, normal year —')
{
  const S = entryShares(100000, 9.98)
  const r = planExitFee({
    shares: S, watermark: 100000, redeemShares: S,
    navExit: 10.5, entryDate: '2026-08-16', exitDate: '2027-01-15',
  })
  check('full exit', r.isFullExit)
  eq('d', r.daysHeld, 153, 0.001)
  eq('D', r.daysInPeriod, 365, 0.001)
  eq('V', r.value, 105210.42)
  eq('P', r.profit, 5210.42)
  eq('F = ROUND(15% × P × d/D, 2)', r.fee, 327.61)
  eq('Payout = V − F', r.payout, 104882.81)
}

console.log('\n— Example 4: mid-year exit, leap year —')
{
  const r = planExitFee({
    shares: 5000, watermark: 50000, redeemShares: 5000,
    navExit: 11.2, entryDate: '2026-01-01', exitDate: '2028-03-01',
  })
  eq('period auto-detected D', r.daysInPeriod, 366, 0.001)
  eq('d (17 Jul 2027 → 1 Mar 2028 incl. 29 Feb)', r.daysHeld, 229, 0.001)
  eq('V', r.value, 56000)
  eq('P', r.profit, 6000)
  eq('F (365 by mistake would give 564.66)', r.fee, 563.11)
  eq('Payout', r.payout, 55436.89)
}

console.log('\n— Example 5: partial exit —')
{
  const r = planExitFee({
    shares: 3000, watermark: 30000, redeemShares: 1000,
    navExit: 12.0, entryDate: '2026-01-01', exitDate: '2027-01-15',
  })
  check('partial exit', !r.isFullExit)
  eq('W_k = W × k/S', r.watermarkSlice, 10000)
  eq('V_k = k × N', r.value, 12000)
  eq('P_k = V_k − W_k', r.profit, 2000)
  eq('d', r.daysHeld, 183, 0.001)
  eq('D', r.daysInPeriod, 365, 0.001)
  eq('F = ROUND(15% × P_k × d/D, 2)', r.fee, 150.41)
  eq('Payout = V_k − F', r.payout, 11849.59)
  eq4('remaining shares S − k', r.remainingShares, 2000)
  eq('remaining watermark W − W_k (per share still 10.00)', r.remainingWatermark, 20000)
}

console.log('\n— Example 6: year 1 loss → year 2 profit —')
{
  const y1 = crystallizeYearEnd({ shares: 10000, watermark: 100000, nav: 9.0 })
  eq('Y1 V', y1.value, 90000)
  eq('Y1 P', y1.profit, -10000)
  eq('Y1 F = 0', y1.fee, 0, 0.0001)
  eq('Y1 watermark stays 100,000', y1.watermarkAfter, 100000)
  const y2 = crystallizeYearEnd({ shares: 10000, watermark: y1.watermarkAfter, nav: 10.8 })
  eq('Y2 V', y2.value, 108000)
  eq('Y2 P (only above the watermark)', y2.profit, 8000)
  eq('Y2 F = 1,200 (NOT 15% × 18,000 = 2,700)', y2.fee, 1200)
  eq4('Y2 C = 1,200 ÷ 10.80', y2.cancelledShares, 111.1111)
  eq4('Y2 S_new', y2.sharesAfter, 9888.8889)
  eq('Y2 W_new', y2.watermarkAfter, 106800)
  // Spec variant: same investor EXITS mid-year 2 — days count from the start
  // of year 2 (17 Jul 2027), NOT from the 2026 entry date.
  const exitY2 = planExitFee({
    shares: 10000, watermark: 100000, redeemShares: 10000,
    navExit: 10.8, entryDate: '2026-08-16', exitDate: '2028-01-15',
  })
  eq('exit variant d (from 17 Jul 2027)', exitY2.daysHeld, 183, 0.001)
  eq('exit variant D (leap)', exitY2.daysInPeriod, 366, 0.001)
  eq('exit variant F = 600.00', exitY2.fee, 600)
}

console.log('\n— Example 7: profit both years —')
{
  const y1 = crystallizeYearEnd({ shares: 10000, watermark: 100000, nav: 11.0 })
  eq('Y1 F', y1.fee, 1500)
  eq4('Y1 C = 1,500 ÷ 11', y1.cancelledShares, 136.3636)
  eq4('Y1 S_new', y1.sharesAfter, 9863.6364)
  eq('Y1 W_new', y1.watermarkAfter, 108500)
  const y2 = crystallizeYearEnd({ shares: y1.sharesAfter, watermark: y1.watermarkAfter, nav: 12.0 })
  eq('Y2 V', y2.value, 118363.64)
  eq('Y2 P = V − 108,500', y2.profit, 9863.64)
  eq('Y2 F = 1,479.55 (only year 2 profit charged)', y2.fee, 1479.55)
}

console.log('\n— Half-penny guard (Excel ROUND, half away from zero) —')
{
  // P = 218.50 → 15% × 218.50 = 32.775 → must round UP to 32.78.
  const r = crystallizeYearEnd({ shares: 10021.85, watermark: 100000, nav: 10.0 })
  eq('F = ROUND(32.775) = 32.78 (naive JS rounding gives 32.77)', r.fee, 32.78)
}

console.log('\n— Workbook fund totals (INVESTOR DATA at closing NAV 10.00) —')
{
  const registry = seedState.investors.map((i) => ({
    name: i.name,
    shares: i.shares,
    watermark: investorWatermark(seedState.txns, i.id, i.watermarkOverride),
  }))
  check('85 investors seeded', registry.length === 85, `got ${registry.length}`)
  const totalShares = registry.reduce((a, r) => a + r.shares, 0)
  eq('outstanding shares (I98)', totalShares, 175215.4912, 5e-4)
  const totalWm = registry.reduce((a, r) => a + r.watermark, 0)
  eq('total funds raised (J98)', totalWm, 1745259.65, 0.02)
  const p = projectCrystallization(registry, 10.0)
  eq('eligible investors', p.eligibleCount, 53, 0.001)
  eq('total ROUNDED performance fee', p.totalFee, 3201.81, 0.005)
  // Σ fee ÷ 10 = 320.181 exactly — the workbook displays the 2dp total 320.18.
  eq('total cancelled shares (from rounded fees)', Math.round(p.totalCancelledShares * 100) / 100, 320.18, 0.0001)
  eq('post-fee NAV remains 10.00', p.navAfter, 10.0, 1e-4)
}

console.log('\n— Workbook KPIs from the seeded fund state —')
{
  const m = computeFundMetrics(seedState)
  eq('NAV/share 2026-08-10 = 8.966388753', m.navPerShare, 8.966388753, 5e-7)
  eq('FY 83/84 ROI = 1.20%', m.fundRoi, 1.2, 0.001)
  eq('NEPSE Return = 0.06% (2599.43 → 2600.93)', m.nepseReturn, 0.06, 0.001)
  eq('Alpha = 1.14%', m.alpha, 1.14, 0.001)
  eq('Net Asset (Fund NAV)', m.fundNav, 1571050.21, 0.02)
  eq('AI & Algo Allocation = 10% × Net Asset', round6(m.fundNav * 0.1), 157105.02, 0.02)
  eq('outstanding shares', m.totalShares, 175215.4912, 5e-4)
  eq('watermark = total funds raised', m.totalWatermark, 1745259.65, 0.02)
}

console.log('\n— Step 4 through the REAL store (mid-year exit charges the prorated fee) —')
{
  const { useFundStore } = await import('../src/lib/store')
  useFundStore.setState(structuredClone(seedState))
  const store = useFundStore.getState()
  // Chirag GC (SN 86, entry NAV 8.865 on 2026-01-03) sits ABOVE the current
  // NAV 8.966388753 — the one seeded investor in profit. PARTIAL exit first:
  // redeem half the shares on 2026-12-01, then fully exit the remainder.
  const inv = store.investors.find((i) => i.kgfUid === 'KGF-086')!
  const s0 = useFundStore.getState()
  const m0 = computeFundMetrics(s0)
  const wmBefore = investorWatermark(s0.txns, inv.id, inv.watermarkOverride)
  const half = Math.floor((inv.shares / 2) * 1e4) / 1e4
  const planP = planExitFee({
    shares: inv.shares, watermark: wmBefore, redeemShares: half,
    navExit: m0.navPerShare, entryDate: inv.entryDate, exitDate: '2026-12-01',
  })
  check('fixture: investor is above watermark (P > 0)', planP.profit > 0, `P = ${planP.profit}`)
  check('fixture: partial exit', !planP.isFullExit)

  const txnP = useFundStore.getState().withdrawShares(inv.id, half, '2026-12-01', 'spec Step 4 partial exit')
  eq('partial txn.perfFee = engine fee', txnP.perfFee ?? 0, planP.fee, 0.001)
  eq('partial txn.perfDaysHeld = d', txnP.perfDaysHeld ?? -1, planP.daysHeld, 0.001)
  eq('partial txn.perfDaysInPeriod = D', txnP.perfDaysInPeriod ?? -1, planP.daysInPeriod, 0.001)
  eq('partial txn.amount = V_k − F (before exit load / tx fee)', txnP.amount, Math.round((planP.value - planP.fee) * 100) / 100, 0.01)
  const s1 = useFundStore.getState()
  const perfRowP = s1.ledger.find((l) => l.category === 'Performance fee' && (l.notes ?? '').includes(inv.name))
  check('"Performance fee" bank row retained by the fund', !!perfRowP && perfRowP.direction === 'IN' && perfRowP.amount === planP.fee)
  const invAfterP = s1.investors.find((i) => i.id === inv.id)!
  const wmAfterP = investorWatermark(s1.txns, inv.id, invAfterP.watermarkOverride)
  eq('remaining watermark = W − W_k', wmAfterP, planP.remainingWatermark, 0.01)
  const wmPerShareBefore = wmBefore / inv.shares
  const wmPerShareAfter = wmAfterP / planP.remainingShares
  // Per-share stays unchanged to within the read-time 2dp rounding of the
  // stored watermark (≤ 0.005 Rs ÷ remaining shares).
  check(
    'watermark PER SHARE unchanged',
    Math.abs(wmPerShareAfter - wmPerShareBefore) < 0.005 / planP.remainingShares + 1e-9,
    `${wmPerShareBefore} → ${wmPerShareAfter}`
  )

  // FULL exit of the remaining shares — fee charged once more on the remaining
  // slice, then everything zeroes out.
  const m1 = computeFundMetrics(s1)
  const wmMid = investorWatermark(s1.txns, inv.id, invAfterP.watermarkOverride)
  const planF = planExitFee({
    shares: invAfterP.shares, watermark: wmMid, redeemShares: invAfterP.shares,
    navExit: m1.navPerShare, entryDate: inv.entryDate, exitDate: '2026-12-15',
  })
  const txnF = useFundStore.getState().withdrawShares(inv.id, invAfterP.shares, '2026-12-15', 'spec Step 4 full exit')
  eq('full txn.perfFee = engine fee', txnF.perfFee ?? 0, planF.fee, 0.001)
  const grossF = planF.value
  const expectedNet = Math.round((grossF - planF.fee - (txnF.exitLoad ?? 0) - 10) * 100) / 100
  eq('net payout = gross − perfFee − exitLoad − tx fee (reconciliation)', txnF.netPaid ?? -1, expectedNet, 0.005)
  const s2 = useFundStore.getState()
  const invAfterF = s2.investors.find((i) => i.id === inv.id)!
  const wmAfterF = investorWatermark(s2.txns, inv.id, invAfterF.watermarkOverride)
  eq('watermark released on full exit → 0', wmAfterF, 0, 0.005)
  eq('shares zeroed', invAfterF.shares, 0, 1e-6)

  // Unparseable entry date: the app refuses to guess — fee 0, payout intact.
  // Fixture: KGF-003 is below water, so a manual watermark override of Rs 1
  // makes the position profitable; with a Bikram entry date the Step 4 fee
  // must still NOT be charged (no profit may be guessed from bad data).
  useFundStore.setState(structuredClone(seedState))
  const inv3 = useFundStore.getState().investors.find((i) => i.kgfUid === 'KGF-003')!
  useFundStore.setState((st: typeof store) => ({
    investors: st.investors.map((i) =>
      i.id === inv3.id ? { ...i, entryDate: 'Magh 15, 2082', watermarkOverride: 1 } : i
    ),
  }))
  const s3 = useFundStore.getState()
  const m3 = computeFundMetrics(s3)
  const wm3 = investorWatermark(s3.txns, inv3.id, 1)
  const profit3 = Math.round(inv3.shares * m3.navPerShare * 100) / 100 - wm3
  check('fixture: overridden position is profitable', profit3 > 0, `P = ${profit3}`)
  const txn3 = useFundStore.getState().withdrawShares(inv3.id, inv3.shares, '2026-12-01', 'unparseable date guard')
  check('unparseable entry date → NO performance fee guessed', !txn3.perfFee)
}

console.log('\n— Recorded mid-year exits (workbook ACCOUNTS) —')
{
  const { KGF_HISTORICAL_EXITS } = await import('../src/lib/seeds')
  eq('3 recorded exits', KGF_HISTORICAL_EXITS.length, 3, 0.001)
  const chirag = KGF_HISTORICAL_EXITS.find((e) => e.investor === 'Chirag GC')!
  eq('Chirag GC partial: 4515 sh @ 8.86 = 40,002.90', chirag.amount, 40002.9, 0.001)
  eq('Chirag GC remaining shares', chirag.remainingShares, 450.02, 0.001)
}

console.log(failures === 0 ? '\n★ ALL PERFORMANCE-FEE TESTS PASSED' : `\n✗ ${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)

// Make this file a module (unique top-level scope) — keeps `tsc --noEmit` clean across scripts.
export {}
