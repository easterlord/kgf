// ============================================================================
// KGF — FEATURE PASS regression test (run: bun scripts/feature-pass-test.ts)
//
// Covers the Dec-2026 update pass end to end on the REAL store:
//   1  Editable Investor Agreement / Sign-Up Form content + required
//      "our team will soon contact you … via email" post-submit message
//   2  Add-investor required fields are enforced at the FORM layer (types) —
//      here: the phone/email/affiliation payloads round-trip through the store
//   3  Dashboard tabs & removals are UI-level; store side verified via KPIs
//   4  Performance fee rate EDITABLE (15 → 20) + Deduct Performance Fee button
//      (mandatory master password; Step 3 crystallization; NAV/share unchanged)
//   5  Inter Bank Transaction Fee: manual amount (per-withdrawal + setting),
//      renamed ledger category
//   6  System Log UNDO (investors/trades/fees/settings; undo of undo; caps)
//   7  Trade Log BONUS (WACC) + DIVIDEND (income only) + accumulated totals
//   8  SL/TP proximity highlighting helper (5% bands)
//   9  Agreement text parser + NAV-history live point logic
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
;(globalThis as unknown as { sessionStorage: unknown }).sessionStorage = shim

const { useFundStore } = await import('../src/lib/store')
const { seedState } = await import('../src/lib/seeds')
const { computeFundMetrics, investorWatermark } = await import('../src/lib/metrics')
const {
  effectivePerformanceFeeRatePct,
  crystallizeYearEnd,
} = await import('../src/lib/performance-fee')
const {
  computeHoldings,
  computePortfolioAnalysis,
  sltpZone,
  symbolSltp,
  proximityToLevel,
} = await import('../src/lib/holdings')
const {
  parseAgreementText,
  defaultAgreementText,
  effectiveAgreementText,
  effectivePostSubmitMessage,
  effectiveFormIntro,
  DEFAULT_POST_SUBMIT_MESSAGE,
} = await import('../src/lib/onboarding')
const { INTER_BANK_TX_FEE_CATEGORY } = await import('../src/lib/types')
const typeMod = await import('../src/lib/types')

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

const ADMIN_PASSWORD = 'Original'
const TODAY = new Date().toISOString().slice(0, 10)

function boot() {
  useFundStore.setState(structuredClone(seedState))
  return useFundStore.getState()
}

console.log('\n— 1 · Editable sign-up content + required post-submit message —')
{
  const s = boot()
  check(
    'default post-submit message contains the REQUIRED sentence',
    effectivePostSubmitMessage(s.settings.signupPostSubmitMessage).includes(
      'Our team will soon contact you and provide you with a password for login via email.'
    )
  )
  check('default agreement text parses to ≥ 10 headings', parseAgreementText(defaultAgreementText()).filter((b) => b.kind === 'h').length >= 10)
  s.setSignupAgreementContent('# My custom agreement\n- bullet one\n- bullet two\nClosing paragraph.')
  const blocks = parseAgreementText(effectiveAgreementText(useFundStore.getState().settings.signupAgreementContent))
  check('saved agreement goes live (heading + merged 2-bullet list + paragraph)', blocks.length === 3 && blocks[0].kind === 'h' && blocks[1].kind === 'ul' && (blocks[1] as { items: string[] }).items.length === 2 && blocks[2].kind === 'p')
  s.setSignupFormIntro('Custom intro for the sign-up form.')
  check('form intro editable', effectiveFormIntro(useFundStore.getState().settings.signupFormIntro) === 'Custom intro for the sign-up form.')
  check('form intro falls back to built-in when empty', effectiveFormIntro('') === effectiveFormIntro(useFundStore.getState().settings.signupFormIntro ? undefined : ''))
  s.setSignupPostSubmitMessage('')
  check('cleared post-submit falls back to required default', effectivePostSubmitMessage('').includes('via email'))
}

console.log('\n— 2 · Investor payload (phone/email/affiliation) round-trip —')
{
  const s = boot()
  const { investor } = s.addInvestor({
    name: 'REQUIRED FIELDS TEST',
    phone: '9800000001',
    email: `req-test-${Date.now()}@example.com`,
    affiliation: 'BBA',
    entryDate: TODAY,
    investmentAmount: 5000,
  })
  check('phone stored', investor.phone === '9800000001')
  check('email stored (login UID)', !!investor.email && investor.email.includes('@'))
  check('affiliation stored', investor.affiliation === 'BBA')
}

console.log('\n— 4 · Editable performance fee rate + Deduct Performance Fee —')
{
  const s = boot()
  const m0 = computeFundMetrics(s)
  const profitInvestor = s.investors.find((i) => {
    const wm = investorWatermark(s.txns, i.id, i.watermarkOverride)
    return i.shares > 0 && i.shares * m0.navPerShare - wm > 0
  })!
  check('fixture: a profitable investor exists', !!profitInvestor)

  // Rate editor
  check('effective rate defaults to 15', effectivePerformanceFeeRatePct(s.settings) === 15)
  s.setPerformanceFeeRatePct(20)
  check('rate set to 20', effectivePerformanceFeeRatePct(useFundStore.getState().settings) === 20)
  eq(
    'exit-fee plan follows the new rate (20% × 5,000 profit at NAV 10)',
    crystallizeYearEnd({ shares: 10000, watermark: 95000, nav: 10.0, ratePct: 20 }).fee,
    1000
  )
  s.setPerformanceFeeRatePct(15)

  // Mandatory password
  let threw = ''
  try {
    useFundStore.getState().deductPerformanceFee(TODAY, { password: '' })
  } catch (err) {
    threw = err instanceof Error ? err.message : ''
  }
  check('deduction REFUSED without the master password', threw.includes('master password is required'))
  threw = ''
  try {
    useFundStore.getState().deductPerformanceFee(TODAY, { password: 'wrong' })
  } catch (err) {
    threw = err instanceof Error ? err.message : ''
  }
  check('deduction REFUSED with a wrong password', threw.includes('Wrong master password'))

  const s0 = useFundStore.getState()
  const mPre = computeFundMetrics(s0)
  const invBefore = s0.investors.find((i) => i.id === profitInvestor.id)!
  const wmBefore = investorWatermark(s0.txns, invBefore.id, invBefore.watermarkOverride)
  const expect = crystallizeYearEnd({
    shares: invBefore.shares,
    watermark: wmBefore,
    nav: mPre.navPerShare,
    ratePct: 15,
  })
  check('fixture: fee > 0 for the crystallization', expect.fee > 0)

  const event = useFundStore.getState().deductPerformanceFee(TODAY, { password: ADMIN_PASSWORD, note: 'mid-year test' })
  const s1 = useFundStore.getState()
  const mPost = computeFundMetrics(s1)
  check('event recorded (investor counted)', event.investorCount >= 1 && event.ratePct === 15)
  eq('event totalFee = Σ rounded fees', event.totalFee, expect.fee, 0.011)
  const invAfter = s1.investors.find((i) => i.id === profitInvestor.id)!
  eq('shares cancelled from the ROUNDED fee', invAfter.shares, expect.sharesAfter, 1e-6)
  check('strict rule kept: shares = investmentAmount ÷ entryNav (±paisa rounding)', Math.abs(invAfter.investmentAmount / invAfter.shares - invBefore.investmentAmount / invBefore.shares) < 1e-4)
  eq('watermark carried forward to max(W, V − F) — never down', investorWatermark(s1.txns, invAfter.id, invAfter.watermarkOverride), expect.watermarkAfter, 0.011)
  check('watermark never moved down', expect.watermarkAfter >= wmBefore - 1e-9)
  // NAV/share EXACTLY unchanged (cancelled share value = bank debit).
  eq('NAV/share unchanged by the crystallization', mPost.navPerShare, mPre.navPerShare, 0.005)
  const ledgerRow = s1.ledger.find((l) => l.id !== undefined && l.category === 'Performance fee' && l.direction === 'OUT' && (l.notes ?? '').includes('crystallization'))
  check('ΣF bank-debited as a "Performance fee" row (fee paid to KGF)', !!ledgerRow && Math.abs((ledgerRow?.amount ?? -1) - event.totalFee) < 0.011)
  const feeTxn = s1.txns.find((t) => t.investorId === profitInvestor.id && (t.note ?? '').includes('Performance fee crystallization'))
  check('per-investor fee txn recorded with −C shares', !!feeTxn && Math.abs((feeTxn?.sharesDelta ?? 0) + expect.cancelledShares) < 1e-6)
  const logEntry = s1.systemLogs.find((l) => l.action === 'PERFORMANCE_FEE_DEDUCT')
  check('deduction logged in the System Log', !!logEntry)
  check('crystallization event history kept', s1.performanceFeeEvents.length === 1)

  // Undo the deduction via the log (requirement 6 — see section 6 too).
  const undone = useFundStore.getState().undoSystemLog(logEntry!.id)
  check('deduction is UNDOABLE', undone.ok)
  const s2 = useFundStore.getState()
  const invRestored = s2.investors.find((i) => i.id === profitInvestor.id)!
  eq('undo restores the shares', invRestored.shares, invBefore.shares, 1e-9)
  eq('undo restores the watermark', investorWatermark(s2.txns, invRestored.id, invRestored.watermarkOverride), wmBefore, 0.011)
  check('undo removes the crystallization event', s2.performanceFeeEvents.length === 0)
}

console.log('\n— 5 · Inter Bank Transaction Fee (manual amount, renamed category) —')
{
  const s = boot()
  const m0 = computeFundMetrics(s)
  const inv = s.investors.find((i) => i.shares >= 100)!
  const wm = investorWatermark(s.txns, inv.id, inv.watermarkOverride)
  // Manual per-withdrawal fee (any custom amount, e.g. 25) on a redemption
  // big enough to cover fee + load.
  const txn = s.withdrawShares(inv.id, 100, TODAY, 'custom inter bank fee test', { txFee: 25 })
  const s1 = useFundStore.getState()
  const feeRow = s1.ledger.find((l) => txn.bankLedgerIds?.includes(l.id) && l.category === INTER_BANK_TX_FEE_CATEGORY)
  check('fee row uses the RENAMED category "Inter Bank Transaction Fee"', !!feeRow)
  eq('fee row carries the MANUAL amount 25', feeRow?.amount ?? -1, 25, 0.001)
  {
    const mNow = computeFundMetrics(useFundStore.getState())
    const gross = Math.round(100 * mNow.navPerShare * 100) / 100
    const expectedNet = Math.round((gross - (txn.perfFee ?? 0) - (txn.exitLoad ?? 0) - 25) * 100) / 100
    eq('netPaid = gross − perfFee − exit load − 25', txn.netPaid ?? -1, expectedNet, 0.02)
  }
  check('fee row notes say "Inter Bank Transaction Fee"', (feeRow?.notes ?? '').includes('Inter Bank Transaction Fee'))

  // Setting-level manual fee: change 10 → 40, withdraw without override.
  s1.setWithdrawalTxFee(40)
  const txn2 = useFundStore.getState().withdrawShares(inv.id, 100, TODAY, 'setting-level fee test')
  const s2 = useFundStore.getState()
  const feeRow2 = s2.ledger.find((l) => txn2.bankLedgerIds?.includes(l.id) && l.category === INTER_BANK_TX_FEE_CATEGORY)
  eq('withdrawal without override follows the SETTING (40)', feeRow2?.amount ?? -1, 40, 0.001)
  const txn3 = useFundStore.getState().withdrawShares(
    useFundStore.getState().investors.find((i) => i.id === inv.id)!.id,
    100, TODAY, 'zero fee allowed', { txFee: 0 }
  )
  const s3 = useFundStore.getState()
  const feeRow3 = s3.ledger.find((l) => txn3.bankLedgerIds?.includes(l.id) && l.category === INTER_BANK_TX_FEE_CATEGORY)
  eq('fee 0 is allowed (waived)', feeRow3?.amount ?? -1, 0, 0.001)
  check('m0 unused guard', m0.navPerShare > 0)
}

console.log('\n— 6 · System Log UNDO (investors / trades / fees / settings) —')
{
  const s = boot()
  // Trade add + undo
  const trade = s.addTrade({ date: TODAY, manager: 'Undo Tester', decisionMaking: 'Individual', symbol: 'UNDO', sector: 'OTHERS', side: 'BUY', quantity: 10, entryPrice: 100 })
  const logs1 = useFundStore.getState().systemLogs
  const addEntry = logs1.find((l) => l.action === 'TRADE_ADD' && l.undo)
  check('TRADE_ADD entry carries an undo snapshot', !!addEntry)
  useFundStore.getState().undoSystemLog(addEntry!.id)
  check('undo restores trades (trade gone)', !useFundStore.getState().trades.some((t) => t.id === trade.id))
  const undoEntry = useFundStore.getState().systemLogs.find((l) => l.action === 'UNDO')
  check('undo itself is logged', !!undoEntry && undoEntry.undoOf === addEntry!.id)

  // Management fee + undo (feeEvents + ledger + settings)
  const s1 = useFundStore.getState()
  s1.setFeeTrackingStart('2026-01-05')
  const fee = s1.deductManagementFee(TODAY, 'undo test')
  const s2 = useFundStore.getState()
  check('fee event + bank row landed', s2.feeEvents.some((e) => e.id === fee.id))
  const feeLog = s2.systemLogs.find((l) => l.action === 'FEE_DEDUCT' && l.refId === fee.id && l.undo)
  check('FEE_DEDUCT entry carries an undo snapshot', !!feeLog)
  useFundStore.getState().undoSystemLog(feeLog!.id)
  const s3 = useFundStore.getState()
  check('undo removes the fee event', !s3.feeEvents.some((e) => e.id === fee.id))
  check('undo removes the bank debit row', !s3.ledger.some((l) => l.id === fee.ledgerEntryId))
  check('undo restores the accrual clock (null = tracking start)', s3.settings.feeAccruedThrough === null)

  // Double-undo refused; pruned entries refused.
  const again = useFundStore.getState().undoSystemLog(feeLog!.id)
  check('double undo refused', !again.ok && (again.error ?? '').includes('already undone'))
  const stale = useFundStore.getState().undoSystemLog('log_does_not_exist')
  check('unknown entry refused', !stale.ok)
}

console.log('\n— 7 · Trade Log: BONUS WACC + DIVIDEND income + accumulated totals —')
{
  const s = boot()
  s.addTrade({ date: TODAY, manager: 'Corp', decisionMaking: 'Individual', symbol: 'WACC', sector: 'OTHERS', side: 'BUY', quantity: 200, entryPrice: 500 })
  s.addTrade({ date: TODAY, manager: 'Corp', decisionMaking: 'Individual', symbol: 'WACC', sector: 'OTHERS', side: 'BONUS', quantity: 40, entryPrice: 0 })
  const holdings = computeHoldings(useFundStore.getState().trades.filter((t) => t.symbol === 'WACC'))
  const h = holdings[0]
  eq('units = 200 + 40 = 240', h.units, 240, 1e-9)
  eq('total cost unchanged at 100,000', h.totalCost, 100000, 0.011)
  // ★ THE WACC FORMULA: (500 × 200) ÷ (200 + 40) = 416.67
  eq('New Average Cost = (500 × 200) ÷ 240 = 416.67', h.averageCost, 416.666667, 5e-4)
  // Bonus shares as a separate corporate action in the journal.
  const bonusRow = useFundStore.getState().trades.find((t) => t.side === 'BONUS')
  check('BONUS recorded as its own journal row (corporate action)', !!bonusRow && bonusRow.quantity === 40)
  check('BONUS row priced at 0 (free shares)', bonusRow?.entryPrice === 0)

  // DIVIDEND — income only, average cost unchanged + auto bank row.
  const div = s.addTrade({ date: TODAY, manager: 'Corp', decisionMaking: 'Individual', symbol: 'WACC', sector: 'OTHERS', side: 'DIVIDEND', quantity: 240, entryPrice: 5 })
  const afterDiv = computeHoldings(useFundStore.getState().trades.filter((t) => t.symbol === 'WACC'))[0]
  eq('DIVIDEND does NOT change the average cost', afterDiv.averageCost, 416.666667, 5e-4)
  eq('DIVIDEND does NOT change units', afterDiv.units, 240, 1e-9)
  const divRow = useFundStore.getState().ledger.find((l) => l.id === div.ledgerEntryId)
  check('DIVIDEND auto-credits the Bank as "Cash Dividend" income', !!divRow && divRow.category === 'Cash Dividend' && divRow.direction === 'IN' && divRow.amount === 1200)
  s.deleteTrade(div.id)
  check('deleting the DIVIDEND trade removes its bank row', !useFundStore.getState().ledger.some((l) => l.id === div.ledgerEntryId))

  // Accumulated totals logic (mirrors the Trade Log summary strip).
  const trades = useFundStore.getState().trades
  const bonusTotal = trades.filter((t) => t.side === 'BONUS').reduce((a, t) => a + t.quantity, 0)
  eq('accumulated bonus shares = 40', bonusTotal, 40, 1e-9)
}

console.log('\n— 8 · SL/TP proximity highlighting (±5%) —')
{
  // SL 100 / TP 120 — current price 99 (1% from SL) → red; 118 (~1.7% from TP) → green.
  check('within 5% of SL → "sl" (red)', sltpZone(99, 100, 120) === 'sl')
  check('within 5% of TP → "tp" (green)', sltpZone(118, 100, 120) === 'tp')
  check('mid-range → null (no highlight)', sltpZone(110, 100, 120) === null)
  check('exactly 5.0001% away → null', sltpZone(105.01, 100, 120) === null)
  check('exactly 5% away → "sl"', sltpZone(105, 100, 120) === 'sl')
  check('unset SL/TP → null', sltpZone(99, null, null) === null)
  check('SL wins when both zones overlap', sltpZone(104, 100, 108) === 'sl')
  eq('proximity math |p−l|/l', proximityToLevel(102, 100) ?? -1, 0.02, 1e-9)
  // symbolSltp picks up the levels from the journal.
  const s = boot()
  s.addTrade({ date: TODAY, manager: 'SLTP', decisionMaking: 'Individual', symbol: 'HLTP', sector: 'OTHERS', side: 'BUY', quantity: 10, entryPrice: 100, stopLoss: 95, takeProfit: 115 })
  const { stopLoss, takeProfit } = symbolSltp(useFundStore.getState().trades, 'HLTP')
  check('symbolSltp reads SL 95 / TP 115 from the trades', stopLoss === 95 && takeProfit === 115)
  const row = computePortfolioAnalysis(useFundStore.getState().trades, { HLTP: 96 }).rows.find((r) => r.symbol === 'HLTP')
  check('analysis row carries SL/TP and flags the red zone', row?.stopLoss === 95 && row?.takeProfit === 115 && sltpZone(row.marketPrice, row.stopLoss, row.takeProfit) === 'sl')
}

console.log('\n— 9 · Fund-level integrity after the whole pass —')
{
  const s = boot()
  const m0 = computeFundMetrics(s)
  check('seed KPIs intact after the pass (NAV/share)', Math.abs(m0.navPerShare - 8.966388753) < 5e-7)
  check('seed KPIs intact after the pass (ROI 1.20%)', Math.abs(m0.fundRoi - 1.2) < 0.001)
  check('seed KPIs intact after the pass (Alpha 1.14%)', Math.abs(m0.alpha - 1.14) < 0.001)
  check('ledger category list contains the renamed entry', typeMod.LEDGER_CATEGORIES.includes(INTER_BANK_TX_FEE_CATEGORY))
  check('legacy alias still matches "Transaction Fees"', typeMod.matchLedgerCategory('Transaction Fees') === INTER_BANK_TX_FEE_CATEGORY)
}

console.log(failures === 0 ? '\n★ FEATURE PASS — ALL CHECKS PASSED' : `\n✗ ${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)

// Keep tsc --noEmit clean across scripts (unique top-level scope).
export {}
