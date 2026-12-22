'use client'

// ============================================================================
// ADMIN MODULE: Portfolio Analysis (★ SPEC UPDATE — requirements 8 & 9)
// A dedicated tab featuring:
//  • A summary table of every current stock holding: Stock Symbol, Total
//    Units, Average Cost, Current Market Price, Total Cost, Current Value,
//    and Profit/Loss (amount & %).
//  • ★ FEATURE (requirement 8) — SL/TP PROXIMITY ROW HIGHLIGHTING: the row
//    glows RED when the current price is within 5% of the symbol's Stop Loss
//    and GREEN when it is within 5% of its Take Profit (level recorded on the
//    symbol's trades).
//  • ★ FIXED (requirement 9) — TWO allocation PIE CHARTS (stock-wise and
//    sector-wise) rebuilt on a plain recharts ResponsiveContainer: slices
//    always render with accurate proportions, and every slice shows its
//    name + share % label; the tooltip carries the Rs value and %.
// Market prices are manual overrides per symbol (settings.stockPrices);
// symbols without an override fall back to their latest trade price, then to
// average cost. BONUS rows raise units at zero cost (avg cost falls); SELL
// rows reduce units + cost on the average-cost method; DIVIDEND rows are cash.
// ============================================================================

import { useMemo, useState } from 'react'
import { AlertTriangle, PieChart as PieIcon, Save, Table2, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { useToast } from '@/hooks/use-toast'
import { useFundStore } from '@/lib/store'
import { computePortfolioAnalysis, sltpZone } from '@/lib/holdings'
import { computeFundMetrics } from '@/lib/metrics'
import { pct, rs } from '@/lib/format'
import { KpiCard, PlValue, SectionCard, useHydrated } from '@/components/kgf/shared'
import { cn } from '@/lib/utils'

/** Deterministic palette — readable on the dark panel background. */
const PIE_COLORS = [
  '#F97316', '#38BDF8', '#34D399', '#A78BFA', '#FBBF24', '#F472B6',
  '#60A5FA', '#4ADE80', '#C084FC', '#FB923C', '#2DD4BF', '#E879F9',
]

interface PieDatum {
  name: string
  value: number
  weight: number
}

/**
 * ★ FIXED PIE (requirement 9) — plain recharts pie on a ResponsiveContainer.
 * The previous version rode the shadcn ChartContainer wrapper, which is
 * built for cartesian charts and could collapse the pie to 0 height / drop
 * labels. This one always renders: percentage labels on the slices, a
 * tooltip with the Rs value + %, and deterministic slice colors.
 */
function AllocationPie({ data, title }: { data: PieDatum[]; title: string }) {
  const total = data.reduce((a, d) => a + d.value, 0)
  return (
    <div className="grid gap-4 sm:grid-cols-[260px_1fr] sm:items-center">
      <div className="mx-auto h-[260px] w-full max-w-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              formatter={(value: number | string, name: string, item) => {
                const datum = (item?.payload ?? {}) as PieDatum
                const share = total > 0 ? ((Number(value) / total) * 100).toFixed(2) : '0.00'
                return [`${rs(Number(value))} · ${share}%`, `${title}: ${name}`]
              }}
              contentStyle={{
                background: '#0F3054',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 8,
                fontSize: 12,
                color: '#fff',
              }}
              itemStyle={{ color: '#e2e8f0' }}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={45}
              outerRadius={95}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
              labelLine={false}
              label={({ name, percent }: { name?: string; percent?: number }) =>
                `${name} ${((percent ?? 0) * 100).toFixed(1)}%`
              }
            >
              {data.map((entry, i) => (
                <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-1 text-xs">
        {data.map((r, i) => (
          <li key={r.name} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-slate-300">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
              />
              <b className="truncate text-slate-100">{r.name}</b>
            </span>
            <span className="shrink-0 tabular-nums text-slate-400">
              {rs(r.value, 0)} · {r.weight.toFixed(2)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PortfolioAnalysisModule() {
  useHydrated()
  const trades = useFundStore((s) => s.trades)
  const investors = useFundStore((s) => s.investors)
  const txns = useFundStore((s) => s.txns)
  const ledger = useFundStore((s) => s.ledger)
  const settings = useFundStore((s) => s.settings)
  const setStockPrice = useFundStore((s) => s.setStockPrice)
  const { toast } = useToast()

  const analysis = useMemo(
    () => computePortfolioAnalysis(trades, settings.stockPrices),
    [trades, settings.stockPrices]
  )
  const metrics = computeFundMetrics({ investors, txns, trades, ledger, settings })

  // Inline price editor state: symbol → draft value (blank clears override).
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({})

  const stockPieData = useMemo<PieDatum[]>(
    () =>
      analysis.rows
        .filter((r) => r.currentValue > 0)
        .map((r) => ({ name: r.symbol, value: r.currentValue, weight: r.weightPct })),
    [analysis.rows]
  )
  const sectorPieData = useMemo<PieDatum[]>(
    () =>
      analysis.sectorRows
        .filter((r) => r.value > 0)
        .map((r) => ({ name: r.sector, value: r.value, weight: r.weightPct })),
    [analysis.sectorRows]
  )

  function savePrice(symbol: string) {
    const raw = (priceDrafts[symbol] ?? '').trim()
    const n = Number(raw)
    try {
      // Blank/0 clears the override — the fallback (latest trade price) applies.
      setStockPrice(symbol, raw !== '' && Number.isFinite(n) && n > 0 ? n : 0)
      toast({
        title: 'Market price updated',
        description:
          raw !== '' && Number.isFinite(n) && n > 0
            ? `${symbol} current price set to ${rs(n)}.`
            : `${symbol} override removed — the latest trade price applies.`,
      })
    } catch (err) {
      toast({ title: 'Could not update', description: err instanceof Error ? err.message : 'Invalid price.', variant: 'destructive' })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Portfolio Current Value" value={rs(analysis.totalValue, 0)} sub={`${analysis.rows.length} holding${analysis.rows.length === 1 ? '' : 's'}`} />
        <KpiCard label="Total Cost" value={rs(analysis.totalCost, 0)} sub="average-cost basis" />
        <KpiCard label="Unrealized P/L" value={rs(analysis.totalPl, 0)} sub={pct(analysis.totalPlPct)} />
        <KpiCard label="Equity MV (NAV input)" value={rs(metrics.portfolioValue, 0)} sub="manual mark-to-market" />
      </div>

      {/* ---------------------------------------------------------------
          HOLDINGS SUMMARY TABLE — spec columns + SL/TP proximity highlight.
         --------------------------------------------------------------- */}
      <SectionCard
        title="Current Holdings — rows glow red near Stop Loss, green near Take Profit"
        actions={
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Table2 className="h-3.5 w-3.5" /> market prices are manual — edit inline
          </span>
        }
      >
        <div className="kgf-scroll max-h-[56vh] overflow-auto rounded-lg border border-white/10">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[#0d2c4d]">
              <TableRow className="border-white/10 hover:bg-transparent">
                <TableHead className="text-slate-300">Stock Symbol</TableHead>
                <TableHead className="text-slate-300">Sector</TableHead>
                <TableHead className="text-right text-slate-300">Total Units</TableHead>
                <TableHead className="text-right text-slate-300">Average Cost</TableHead>
                <TableHead className="text-right text-slate-300">Current Market Price</TableHead>
                <TableHead className="text-right text-slate-300">Stop Loss</TableHead>
                <TableHead className="text-right text-slate-300">Take Profit</TableHead>
                <TableHead className="text-right text-slate-300">Total Cost</TableHead>
                <TableHead className="text-right text-slate-300">Current Value</TableHead>
                <TableHead className="text-right text-slate-300">P/L (Rs)</TableHead>
                <TableHead className="text-right text-slate-300">P/L (%)</TableHead>
                <TableHead className="text-right text-slate-300">Weight</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className="py-8 text-center text-slate-400">
                    No holdings yet — record BUY / BONUS trades in the Trade Log and they appear here.
                  </TableCell>
                </TableRow>
              ) : (
                analysis.rows.map((r) => {
                  const draft = priceDrafts[r.symbol]
                  // ★ FEATURE (requirement 8) — SL/TP ±5% proximity zone.
                  const zone = sltpZone(r.marketPrice, r.stopLoss, r.takeProfit, 0.05)
                  const zoneRow =
                    zone === 'sl'
                      ? 'border-l-4 border-rose-500 bg-rose-500/15'
                      : zone === 'tp'
                        ? 'border-l-4 border-emerald-500 bg-emerald-500/15'
                        : 'border-white/5'
                  return (
                    <TableRow
                      key={r.symbol}
                      className={cn(
                        zoneRow,
                        zone && zone !== null ? 'hover:bg-white/10' : 'hover:bg-white/5'
                      )}
                    >
                      <TableCell className="font-bold text-white">
                        <span className="flex items-center gap-1.5">
                          {r.symbol}
                          {zone === 'sl' ? (
                            <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/25 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-300" title={`Within 5% of Stop Loss ${rs(r.stopLoss ?? 0)}`}>
                              <AlertTriangle className="h-2.5 w-2.5" /> near SL
                            </span>
                          ) : null}
                          {zone === 'tp' ? (
                            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/25 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300" title={`Within 5% of Take Profit ${rs(r.takeProfit ?? 0)}`}>
                              <Target className="h-2.5 w-2.5" /> near TP
                            </span>
                          ) : null}
                        </span>
                      </TableCell>
                      <TableCell className="text-slate-300">{r.sector}</TableCell>
                      <TableCell className="text-right tabular-nums text-slate-100">
                        {r.units.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-slate-300">{rs(r.averageCost)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Input
                            aria-label={`Market price of ${r.symbol}`}
                            type="number"
                            step="0.01"
                            min="0"
                            value={draft ?? String(r.marketPrice)}
                            onChange={(e) => setPriceDrafts((d) => ({ ...d, [r.symbol]: e.target.value }))}
                            onBlur={() => savePrice(r.symbol)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                savePrice(r.symbol)
                              }
                            }}
                            className="h-7 w-28 border-white/15 bg-white/5 text-right text-xs tabular-nums text-white focus-visible:ring-[#F97316]"
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Save market price of ${r.symbol}`}
                            onClick={() => savePrice(r.symbol)}
                            className="h-7 w-7 p-0 text-slate-400 hover:bg-white/10 hover:text-white"
                          >
                            <Save className="h-3 w-3" />
                          </Button>
                        </div>
                        {settings.stockPrices[r.symbol] ? (
                          <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-wider text-amber-300">manual</span>
                        ) : (
                          <span className="mt-0.5 block text-[9px] uppercase tracking-wider text-slate-500">last trade</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-rose-300/80">
                        {r.stopLoss != null ? rs(r.stopLoss) : '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-emerald-300/80">
                        {r.takeProfit != null ? rs(r.takeProfit) : '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-slate-200">{rs(r.totalCost)}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-white">{rs(r.currentValue)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        <PlValue value={r.plAmount}>{rs(r.plAmount)}</PlValue>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <PlValue value={r.plAmount}>{pct(r.plPct)}</PlValue>
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-slate-300">{pct(r.weightPct)}</TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Units = BUY + BONUS − SELL (average-cost method: a SELL reduces cost by the average, a
          BONUS adds free units so the average falls — WACC New Avg = (Prev Avg × Existing) ÷
          (Existing + Bonus)). Current Market Price is manual per symbol — blank/absent falls back
          to the symbol&apos;s latest trade price, then average cost. <b className="text-slate-300">Row
          highlighting:</b> red when the current price is within 5% of the symbol&apos;s Stop Loss,
          green when within 5% of its Take Profit (levels come from the symbol&apos;s trades).
        </p>
      </SectionCard>

      {/* ---------------------------------------------------------------
          TWO FIXED PIE CHARTS — accurate slices, % labels, Rs tooltips.
         --------------------------------------------------------------- */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Stock-wise Allocation"
          actions={
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <PieIcon className="h-3.5 w-3.5" /> % of current value
            </span>
          }
        >
          {stockPieData.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No holdings to allocate yet.</p>
          ) : (
            <AllocationPie data={stockPieData} title="Stock" />
          )}
        </SectionCard>

        <SectionCard
          title="Sector-wise Allocation"
          actions={
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <PieIcon className="h-3.5 w-3.5" /> % of current value
            </span>
          }
        >
          {sectorPieData.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No holdings to allocate yet.</p>
          ) : (
            <AllocationPie data={sectorPieData} title="Sector" />
          )}
        </SectionCard>
      </div>
    </div>
  )
}
