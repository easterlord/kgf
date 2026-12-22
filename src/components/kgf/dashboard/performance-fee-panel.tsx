'use client'

// ============================================================================
// ★ PERFORMANCE FEE SECTION (admin Dashboard → Performance Fee tab) — the KGF
// performance fee engine surfaced for the admin, per "KGF Performance Fee
// maths and process":
//
//   • Fund-parameter chips: Performance fee rate (EDITABLE — requirement 4,
//     e.g. 15% → 20%), FY 2083/84 period (D = 365), FY 2084/85 next period
//     (D = 366, leap), crystallization date 2027-07-16.
//   • LIVE crystallization projection at an editable closing NAV (workbook
//     check value: 10.00) — eligible investors, Σ rounded fee, cancelled
//     shares derived from the ROUNDED fees, NAV/share after (unchanged).
//     Workbook totals at 15% / NAV 10.00: 53 of 85 eligible · Rs 3,201.81 ·
//     320.18 — every figure follows the editable rate.
//   • ★ FEATURE — "Deduct Performance Fee" button (like the Management Fee
//     deduction): runs the Step 3 crystallization NOW at the CURRENT NAV with
//     a MANDATORY master-password prompt (requirement 4). Results land in the
//     crystallization history below.
//   • Performance fees collected on exits (ledger rows, newest first).
//
// REMOVED per requirement 3: the "AI & ALGO ALLOCATION" card and the
// "Recorded Exit (workbook ACCOUNTS)" section.
//
// NAV HISTORY CARD — the 54 valuation points of the workbook's KGF Chart sheet
// (2026-01-05 Rs 9.14 → 2026-08-10 Rs 8.97) PLUS a live "now" point at the
// CURRENT NAV/share: the line re-plots immediately whenever a management fee
// is deducted (requirement 9).
// ============================================================================

import { useMemo, useState } from 'react'
import { Info, LineChart as LineChartIcon, Save, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { SectionCard, StatChip } from '@/components/kgf/shared'
import { useFundStore } from '@/lib/store'
import { computeFundMetrics, investorWatermark } from '@/lib/metrics'
import {
  KGF_CURRENT_PERIOD,
  KGF_NEXT_PERIOD,
  calendarDaysInPeriod,
  effectivePerformanceFeeRatePct,
  projectCrystallization,
} from '@/lib/performance-fee'
import { KGF_NAV_HISTORY, latestNavPoint } from '@/lib/nav-history'
import { dateInputValue, kgfDate, pct, rs } from '@/lib/format'
import { MasterPasswordDialog } from '@/components/kgf/security/master-password-dialog'
import { useToast } from '@/hooks/use-toast'

const NAV_CHART_CONFIG = {
  nav: { label: 'NAV/share', color: '#F97316' },
} satisfies ChartConfig

/**
 * FEATURE (requirement 9) — the NAV History line chart is LIVE: the static
 * 54 KGF Chart valuations are followed by a "Now (live)" point at the CURRENT
 * NAV/share, so the moment a management fee is deducted (or any NAV input
 * changes) the updated point/line plots immediately.
 */
export function NavHistoryCard() {
  const investors = useFundStore((s) => s.investors)
  const txns = useFundStore((s) => s.txns)
  const trades = useFundStore((s) => s.trades)
  const ledger = useFundStore((s) => s.ledger)
  const settings = useFundStore((s) => s.settings)

  const metrics = computeFundMetrics({ investors, txns, trades, ledger, settings })
  const latest = latestNavPoint()

  const data = useMemo(() => {
    const points = KGF_NAV_HISTORY.map((p) => ({ date: p.date, nav: p.nav }))
    const liveNav = Number(metrics.navPerShare)
    if (Number.isFinite(liveNav) && liveNav > 0) {
      // Append the live point only when it differs from the last recorded
      // valuation — after a fee deduction the NAV moves and the line follows.
      if (Math.abs(liveNav - latest.nav) > 0.001) {
        points.push({ date: `${dateInputValue()} · now`, nav: Math.round(liveNav * 100) / 100 })
      }
    }
    return points
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.navPerShare, latest.nav])

  return (
    <SectionCard
      title="NAV History — KGF Chart valuations"
      actions={
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {data.length} points · latest {rs(latest.nav)} ({kgfDate(latest.date)})
          {data.length > KGF_NAV_HISTORY.length ? ' + live now' : ''}
        </span>
      }
    >
      <ChartContainer config={NAV_CHART_CONFIG} className="h-[220px] w-full">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#94a3b8', fontSize: 10 }}
            tickFormatter={(v: string) => v.slice(5)}
            minTickGap={28}
          />
          <YAxis
            domain={['dataMin - 0.15', 'dataMax + 0.15']}
            tickLine={false}
            axisLine={false}
            width={44}
            tick={{ fill: '#94a3b8', fontSize: 10 }}
            tickFormatter={(v: number) => v.toFixed(2)}
          />
          <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
          <ReferenceLine
            y={8.86}
            stroke="#38BDF8"
            strokeDasharray="4 4"
            label={{ value: 'FY 83/84 open 8.86', position: 'insideBottomRight', fill: '#38BDF8', fontSize: 10 }}
          />
          <ReferenceLine x={KGF_CURRENT_PERIOD.start} stroke="#F97316" strokeDasharray="3 3" />
          <Line
            type="monotone"
            dataKey="nav"
            stroke="var(--color-nav)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ChartContainer>
      <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        54 valuation points from the KGF Chart sheet — 2026-01-05 (Rs 9.14) through 2026-08-10
        (Rs 8.97) — plus a LIVE &ldquo;now&rdquo; point at the current NAV/share whenever it differs from the
        last recorded valuation: deduct the management fee and the updated line plots immediately. The
        orange dashed line marks the FY 2083/84 start (2026-07-17); the FY Opening NAV 8.86 anchors
        Fund ROI = (Latest NAV − 8.86) ÷ 8.86.
      </p>
    </SectionCard>
  )
}

/**
 * The performance-fee dashboard block: editable rate + parameter chips +
 * live crystallization projection + the Deduct Performance Fee button +
 * exit-fee records + crystallization history.
 */
export function PerformanceFeeSection() {
  const investors = useFundStore((s) => s.investors)
  const txns = useFundStore((s) => s.txns)
  const trades = useFundStore((s) => s.trades)
  const ledger = useFundStore((s) => s.ledger)
  const settings = useFundStore((s) => s.settings)
  const performanceFeeEvents = useFundStore((s) => s.performanceFeeEvents)
  const setPerformanceFeeRatePct = useFundStore((s) => s.setPerformanceFeeRatePct)
  const deductPerformanceFee = useFundStore((s) => s.deductPerformanceFee)
  const { toast } = useToast()

  // ★ FEATURE (requirement 4) — the EDITABLE performance fee rate. Saved in
  // settings; every calculation, summary and heading below follows it.
  const ratePct = effectivePerformanceFeeRatePct(settings)
  const [rateInput, setRateInput] = useState(String(ratePct))
  const [rateSynced, setRateSynced] = useState(ratePct)
  if (rateSynced !== ratePct) {
    setRateSynced(ratePct)
    setRateInput(String(ratePct))
  }

  function saveRate() {
    const n = Number(rateInput)
    try {
      setPerformanceFeeRatePct(n)
      toast({
        title: 'Performance fee rate updated',
        description: `Rate set to ${Number.isFinite(n) ? round2Str(n) : '?'}% — all calculations, summaries and headings now follow it.`,
      })
    } catch (err) {
      toast({ title: 'Invalid rate', description: err instanceof Error ? err.message : 'Enter a number between 0 and 100.', variant: 'destructive' })
    }
  }

  // Editable closing NAV — the workbook's check value is 10.00 (INVESTOR DATA M1).
  const [closingNavInput, setClosingNavInput] = useState('10.00')
  const closingNav = Math.max(Number(closingNavInput) || 0, 0)

  const dCurrent = calendarDaysInPeriod(KGF_CURRENT_PERIOD) ?? 365
  const dNext = calendarDaysInPeriod(KGF_NEXT_PERIOD) ?? 366

  const projection = useMemo(() => {
    if (closingNav <= 0) return null
    const registry = investors.map((i) => ({
      name: i.name,
      shares: i.shares,
      watermark: investorWatermark(txns, i.id, i.watermarkOverride),
    }))
    return projectCrystallization(registry, closingNav, ratePct)
  }, [investors, txns, closingNav, ratePct])

  // Fees actually collected on exits (newest first) — live from the ledger.
  const perfFeeRows = ledger.filter((l) => l.category === 'Performance fee').slice(0, 3)

  // ------------------------------------------------------------------
  // ★ FEATURE — DEDUCT PERFORMANCE FEE (mandatory master password).
  // ------------------------------------------------------------------
  const [deductGateOpen, setDeductGateOpen] = useState(false)

  function executeDeduction(password: string) {
    try {
      const event = deductPerformanceFee(dateInputValue(), { password })
      toast({
        title: 'Performance fee deducted',
        description: `${rs(event.totalFee)} crystallized for ${event.investorCount} investor(s) @ NAV/share ${rs(event.navAtFee)} (${event.ratePct}%) — ${event.totalCancelledShares.toLocaleString('en-US', { maximumFractionDigits: 4 })} shares cancelled, bank debited, NAV/share unchanged.`,
      })
    } catch (err) {
      toast({
        title: 'Could not deduct the performance fee',
        description: err instanceof Error ? err.message : 'Unexpected error.',
        variant: 'destructive',
      })
    }
  }

  return (
    <SectionCard
      title={`Performance Fee — ${pct(ratePct, ratePct % 1 === 0 ? 0 : 2)} of each investor's profit above their high-water mark`}
      actions={
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Closing NAV</span>
          <input
            aria-label="Closing NAV for the crystallization projection"
            type="number"
            step="0.01"
            min="0"
            value={closingNavInput}
            onChange={(e) => setClosingNavInput(e.target.value)}
            className="h-7 w-24 rounded border border-white/15 bg-white/5 px-2 text-right text-xs tabular-nums text-white focus-visible:ring-[#F97316]"
          />
          <Button
            size="sm"
            onClick={() => setDeductGateOpen(true)}
            className="ml-1 bg-[#F97316] font-bold text-white hover:bg-[#FB8C00]"
          >
            <Wallet className="mr-1.5 h-3.5 w-3.5" /> Deduct Performance Fee
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {/* ★ Performance fee rate — EDITABLE (requirement 4) */}
        <div className="rounded-md border border-[#F97316]/40 bg-[#F97316]/10 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-200">Performance fee rate</p>
          <div className="mt-1 flex items-center gap-1.5">
            <Input
              aria-label="Performance fee rate (%)"
              type="number"
              step="0.5"
              min="0"
              max="100"
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  saveRate()
                }
              }}
              className="h-7 w-20 border-white/15 bg-white/5 px-2 text-right text-sm font-bold tabular-nums text-white focus-visible:ring-[#F97316]"
            />
            <span className="text-sm font-bold text-white">%</span>
            <Button size="sm" variant="ghost" onClick={saveRate} className="h-7 w-7 shrink-0 p-0 text-slate-300 hover:bg-white/10 hover:text-white" aria-label="Save performance fee rate">
              <Save className="h-3.5 w-3.5" />
            </Button>
          </div>
          <p className="mt-1 text-[10px] leading-snug text-slate-400">
            editable — e.g. 20 instead of 15
          </p>
        </div>
        <StatChip label={`Period ${KGF_CURRENT_PERIOD.label} (D)`} value={`17 Jul 2026 → 16 Jul 2027 · ${dCurrent}d`} />
        <StatChip label="Crystallization Date" value={kgfDate(KGF_CURRENT_PERIOD.end)} />
        <StatChip label={`Next ${KGF_NEXT_PERIOD.label} (D — leap)`} value={`${dNext}d · 29 Feb 2028`} />
      </div>

      {/* Live crystallization projection at the closing NAV */}
      <div className="mt-3 rounded-lg border border-[#F97316]/25 bg-[#F97316]/5 p-3">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-orange-200">
          Year-end crystallization projection — Step 3 (full {pct(ratePct, ratePct % 1 === 0 ? 0 : 2)}, NO d/D proration)
        </p>
        {projection ? (
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            <StatChip label="Investors" value={`${projection.rows.length}`} />
            <StatChip label="Eligible (P > 0)" value={`${projection.eligibleCount} of ${projection.rows.length}`} />
            <div className="rounded-md border border-[#F97316]/30 bg-[#F97316]/10 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-200">Total Performance Fee</p>
              <p className="text-sm font-bold tabular-nums text-white">{rs(projection.totalFee)}</p>
            </div>
            <StatChip
              label="Cancelled Shares (F ÷ N)"
              value={projection.totalCancelledShares.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            />
            <StatChip label="NAV/share After" value={rs(projection.navAfter)} />
          </div>
        ) : (
          <p className="text-sm text-slate-400">Enter a positive closing NAV to project the crystallization.</p>
        )}
        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          F = ROUND({pct(ratePct, ratePct % 1 === 0 ? 0 : 2)} × max(0, V − W), 2) — no time factor at year-end (profit already reflects the
          holding period). Cancelled shares C = F ÷ N come from the ROUNDED fee; W_new = max(W, V − F)
          never moves down; the fund&apos;s NAV/share is unchanged because only fee-payers&apos; shares are
          cancelled. Workbook check at rate {pct(ratePct, ratePct % 1 === 0 ? 0 : 2)} / NAV 10.00.
        </p>
      </div>

      {/* Recent performance fee flows + crystallization history */}
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-2">
            <LineChartIcon className="h-4 w-4 text-[#FDBA74]" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Performance Fee Flows (Bank ledger)</p>
          </div>
          {perfFeeRows.length === 0 ? (
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              None recorded yet. Mid-year exits pay F = ROUND({pct(ratePct, ratePct % 1 === 0 ? 0 : 2)} × max(0, P_k) × d ÷ D, 2) — withheld
              automatically on every redemption; the Deduct Performance Fee button books the year-end crystallization.
            </p>
          ) : (
            <ul className="mt-1 space-y-1">
              {perfFeeRows.map((l) => {
                const isIncome = l.direction === 'IN'
                return (
                  <li key={l.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-slate-300">
                      {kgfDate(l.date)} · {(l.notes ?? '').split('—')[0]?.trim()}
                    </span>
                    <b className={`shrink-0 tabular-nums ${isIncome ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {isIncome ? '+' : '−'}
                      {rs(l.amount)}
                    </b>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#F97316]" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Crystallization History (Deduct button)</p>
          </div>
          {performanceFeeEvents.length === 0 ? (
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              No crystallization has been executed yet. Press &ldquo;Deduct Performance Fee&rdquo; (master password
              required) to run Step 3 now at the current NAV — it charges {pct(ratePct, ratePct % 1 === 0 ? 0 : 2)} of every
              profitable investor&apos;s profit above their watermark.
            </p>
          ) : (
            <ul className="mt-1 space-y-1">
              {performanceFeeEvents.slice(0, 3).map((ev) => (
                <li key={ev.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-slate-300">
                    {kgfDate(ev.date)} · {ev.investorCount} investor(s) @ {rs(ev.navAtFee)} ({ev.ratePct}%)
                  </span>
                  <b className="shrink-0 tabular-nums text-emerald-300">
                    {rs(ev.totalFee)} · {ev.totalCancelledShares.toLocaleString('en-US', { maximumFractionDigits: 2 })} sh
                  </b>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ★ MANDATORY MASTER PASSWORD GATE (requirement 4) */}
      <MasterPasswordDialog
        open={deductGateOpen}
        onOpenChange={setDeductGateOpen}
        title="Deduct Performance Fee — Master Password Required"
        description={`Runs the Step 3 year-end crystallization NOW at the current NAV/share: ${pct(ratePct, ratePct % 1 === 0 ? 0 : 2)} of each profitable investor's profit above their high-water mark is charged by cancelling shares from the ROUNDED fee; the watermark carries forward and the fund's NAV/share is unchanged. Confirm the admin master password to execute.`}
        actionLabel="Confirm Deduction"
        onVerified={() => {}}
        onVerifiedWithPassword={executeDeduction}
      />
    </SectionCard>
  )
}

/** "15", "17.5", "20" — trim trailing zeros on integer-like rates. */
function round2Str(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)
}
