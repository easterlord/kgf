// ============================================================================
// KGF — historical NAV/share valuations (the workbook's "KGF Chart" sheet).
// 54 valuation points, 2026-01-05 (Rs 9.14) through 2026-08-10 (Rs 8.97).
// The admin dashboard's NAV History chart and the "latest valuation" KPI read
// from this dataset — keep it in sync with the KGF Chart sheet.
// ============================================================================

export interface NavPoint {
  /** Valuation date (ISO yyyy-mm-dd). */
  date: string
  /** Fund NAV/share in Rs (2dp as recorded in the KGF Chart sheet). */
  nav: number
}

/** Chronological NAV history — oldest first, exactly as in the workbook. */
export const KGF_NAV_HISTORY: NavPoint[] = [
  { date: '2026-01-05', nav: 9.14 },
  { date: '2026-01-08', nav: 9.09 },
  { date: '2026-01-15', nav: 9.23 },
  { date: '2026-01-26', nav: 9.99 },
  { date: '2026-02-12', nav: 9.64 },
  { date: '2026-02-16', nav: 9.71 },
  { date: '2026-02-19', nav: 9.66 },
  { date: '2026-02-26', nav: 9.73 },
  { date: '2026-03-01', nav: 9.74 },
  { date: '2026-03-09', nav: 10.02 },
  { date: '2026-03-16', nav: 9.82 },
  { date: '2026-03-19', nav: 10.02 },
  { date: '2026-03-23', nav: 10.22 },
  { date: '2026-03-26', nav: 10.23 },
  { date: '2026-03-29', nav: 9.98 },
  { date: '2026-03-30', nav: 9.84 },
  { date: '2026-04-06', nav: 9.51 },
  { date: '2026-04-09', nav: 9.64 },
  { date: '2026-04-14', nav: 9.73 },
  { date: '2026-04-16', nav: 9.66 },
  { date: '2026-04-20', nav: 9.59 },
  { date: '2026-04-23', nav: 9.42 },
  { date: '2026-04-27', nav: 9.39 },
  { date: '2026-04-30', nav: 9.13 },
  { date: '2026-05-05', nav: 8.97 },
  { date: '2026-05-07', nav: 9.1 },
  { date: '2026-05-15', nav: 9.36 },
  { date: '2026-05-18', nav: 9.09 },
  { date: '2026-05-21', nav: 9.14 },
  { date: '2026-05-25', nav: 9.22 },
  { date: '2026-05-28', nav: 9.22 },
  { date: '2026-06-01', nav: 9.15 },
  { date: '2026-06-04', nav: 9.21 },
  { date: '2026-06-08', nav: 9.17 },
  { date: '2026-06-11', nav: 9.18 },
  { date: '2026-06-15', nav: 9.09 },
  { date: '2026-06-18', nav: 9.12 },
  { date: '2026-06-20', nav: 9.1 },
  { date: '2026-06-22', nav: 9.16 },
  { date: '2026-06-25', nav: 9.05 },
  { date: '2026-06-29', nav: 8.99 },
  { date: '2026-07-02', nav: 9.09 },
  { date: '2026-07-02', nav: 9.03 },
  { date: '2026-07-09', nav: 8.88 },
  { date: '2026-07-13', nav: 8.83 },
  { date: '2026-07-16', nav: 8.86 },
  { date: '2026-07-20', nav: 9.21 },
  { date: '2026-07-23', nav: 9.14 },
  { date: '2026-07-24', nav: 9.19 },
  { date: '2026-07-27', nav: 9.04 },
  { date: '2026-07-30', nav: 8.73 },
  { date: '2026-08-03', nav: 8.98 },
  { date: '2026-08-06', nav: 8.96 },
  { date: '2026-08-10', nav: 8.97 },
]

/** The most recent valuation point (2026-08-10 · Rs 8.97). */
export function latestNavPoint(): NavPoint {
  return KGF_NAV_HISTORY[KGF_NAV_HISTORY.length - 1]
}

/** NAV/share on or before `dateIso` (null when the history starts later). */
export function navOnOrBefore(dateIso: string): NavPoint | null {
  let found: NavPoint | null = null
  for (const p of KGF_NAV_HISTORY) {
    if (p.date <= dateIso) found = p
    else break
  }
  return found
}
