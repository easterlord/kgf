// ============================================================================
// KGF FY 83/84 — Seed data: the fund's REAL state, generated from the
// Performance_Fee_NAV_Calculation_Corrected.xlsx workbook (single source of
// truth). The store BOOTS with this state so the dashboard reproduces the
// workbook exactly:
//
//   Outstanding shares   175,215.4912  (INVESTOR DATA I98 — 85 investors)
//   NAV/share 2026-08-10 8.966388753  → displays Rs 8.97 (KGF Chart last point)
//   FY 83/84 ROI         1.20%  = (8.966388753 − 8.86) ÷ 8.86
//   NEPSE 2599.43 → 2600.93      Return 0.06%
//   Alpha                1.14%  = Fund ROI − NEPSE Return
//   Net Asset (Fund NAV) Rs 1,571,050.21
//     = Kalash portfolio 1,086,622.00 + bank 83,871.94 + broker 412,798.87
//       − remaining management fee payable 12,242.60
//   AI & Algo Allocation Rs 157,105.02 = 10% × Net Asset (Dashboard G71)
//   Total funds raised   Rs 1,745,259.65 (INVESTOR DATA J98 — Σ watermarks)
//
// Demo credentials are documented in DOCS.md / IMPLEMENTATION_GUIDE.md.
// ============================================================================

import { hashPassword, round2, round6 } from './format'
import { DEFAULT_MANAGEMENT_FEE_PCT } from './fees'
import { averageEntryNav } from './txn-math'
import { KGF_LATEST_NAV, KGF_DEFAULT_PERFORMANCE_FEE_RATE_PCT } from './performance-fee'
import { KGF_INVESTOR_REGISTRY } from './investor-registry-data'
import { DEFAULT_POST_SUBMIT_MESSAGE } from './onboarding'
import { DEFAULT_SECTORS } from './types'
import type { FundState, Investor, InvestorTxn, LedgerEntry, SocialLink, Trade } from './types'

/** STEP 5: fee tracking starts on the day the fund ledger opens (no back-charging). */
const FEE_TRACKING_START = '2026-01-05'

// FEATURE (market data): the KGF workbook's own "IMPORTANT DATA" strip —
// INITIAL NEPSE INDEX 2599.43 (Shrawan 01, 2083) and CURRENT NEPSE INDEX
// 2600.93 (2026-08-10 close, Dashboard Z8). These seed the three performance
// formulas; every value stays admin-editable afterwards.
export const SEED_NEPSE_OPENING_INDEX = 2599.43
export const SEED_NEPSE_LATEST_INDEX = 2600.93
export const SEED_FY_OPENING_NAV = 8.86 // "NAV FY 83/84 START" (2026-07-16 close)

/** Workbook ACCOUNTS opening balances (EBL bank / broker settlement). */
const SEED_BANK_OPENING = 137337.15
const SEED_BROKER_OPENING = 154581.32

/** Workbook Dashboard G50 — "Less: Remaining Management Fee" liability. */
export const SEED_REMAINING_MGT_FEE = 12242.6

/**
 * FEATURE (admin control panel): the six official KGF platforms pre-seeded so
 * the investor portal's socials card is never empty. hrefs are '#'
 * placeholders — the admin replaces them with the real URLs from the
 * Dashboard's Social Media manager (nothing here is invented).
 */
const SEED_SOCIAL_LINKS: SocialLink[] = [
  { id: 'soc_web', platform: 'Website', url: '#', handle: 'KGF FY 83/84 — official site', createdAt: '2026-01-05T00:00:00.000Z' },
  { id: 'soc_fb', platform: 'Facebook', url: '#', handle: 'KGF FY 83/84 — official page', createdAt: '2026-01-05T00:00:00.000Z' },
  { id: 'soc_ig', platform: 'Instagram', url: '#', handle: 'KGF FY 83/84 — official account', createdAt: '2026-01-05T00:00:00.000Z' },
  { id: 'soc_x', platform: 'X / Twitter', url: '#', handle: 'KGF FY 83/84 — official account', createdAt: '2026-01-05T00:00:00.000Z' },
  { id: 'soc_tg', platform: 'Telegram', url: '#', handle: 'KGF investor announcements', createdAt: '2026-01-05T00:00:00.000Z' },
  { id: 'soc_mail', platform: 'Email', url: '#', handle: 'KGF admin desk', createdAt: '2026-01-05T00:00:00.000Z' },
]

/**
 * ★ RECORDED MID-YEAR EXITS (Step 4 history) — the workbook's ACCOUNTS
 * "Investor Withdrawal" rows. These investors were removed from INVESTOR DATA
 * (85 holders remain) — kept as the fund's exit record for the Dashboard's
 * performance-fee card. Amounts are exactly the bank debits recorded in the
 * workbook; share counts and NAVs come from the row notes.
 */
export interface HistoricalExit {
  date: string
  investor: string
  /** Shares redeemed (workbook note). */
  shares: number
  /** NAV/share at the exit (workbook note). */
  nav: number
  /** Bank debit actually recorded (Rs). */
  amount: number
  /** Shares left after the exit (0 = full exit). */
  remainingShares: number
  note: string
}

export const KGF_HISTORICAL_EXITS: HistoricalExit[] = [
  {
    date: '2026-07-17',
    investor: 'Pranjila Thapa',
    shares: 501,
    nav: 8.86,
    amount: 4441.31,
    remainingShares: 0,
    note: 'All outstanding shares (501 units) removed from Investor Data @ 8.86 NAV',
  },
  {
    date: '2026-07-17',
    investor: 'Chirag GC',
    shares: 4515,
    nav: 8.86,
    amount: 40002.9,
    remainingShares: 450.02,
    note: 'Partial withdrawal: 4515 shares removed, 450.02 shares left @ 8.86 NAV',
  },
  {
    date: '2026-07-31',
    investor: 'Shubhechchha Dallakoti',
    shares: 1000.47,
    nav: 9.01,
    amount: 9003.0,
    remainingShares: 0,
    note: 'All outstanding shares (1000.47 units) removed from Investor Data @ 9.01 NAV',
  },
]

/** The ACCOUNTS journal, FY 83/84 (rows 3-16) — exactly as recorded. */
const SEED_LEDGER: LedgerEntry[] = [
  { id: 'led_open_bank', date: '2026-01-05', account: 'BANK', direction: 'OPENING', category: 'Funds Transfer', label: 'Starting Balance', notes: 'EBL operating account (workbook ACCOUNTS I2)', amount: SEED_BANK_OPENING },
  { id: 'led_open_broker', date: '2026-01-05', account: 'BROKER', direction: 'OPENING', category: 'Funds Transfer', label: 'Starting Balance', notes: 'Broker settlement account (workbook ACCOUNTS J2)', amount: SEED_BROKER_OPENING },
  { id: 'led_w1', date: '2026-07-17', account: 'BANK', direction: 'OUT', category: 'Investor Withdrawal', label: 'Investor Withdrawal', notes: 'Pranjila Thapa — all outstanding shares (501 units) removed from Investor Data @ 8.86 NAV', amount: 4441.31 },
  { id: 'led_w2', date: '2026-07-17', account: 'BANK', direction: 'OUT', category: 'Investor Withdrawal', label: 'Investor Withdrawal', notes: 'Chirag GC — partial withdrawal: 4515 shares removed, 450.02 shares left @ 8.86 NAV', amount: 40002.9 },
  { id: 'led_f1', date: '2026-07-17', account: 'BANK', direction: 'OUT', category: 'Miscellaneous Expense', label: 'Miscellaneous Expenses', notes: 'Bank-to-bank transfer fee', amount: 8 },
  { id: 'led_s1', date: '2026-07-17', account: 'BROKER', direction: 'IN', category: 'Securities Sales', label: 'Securities Sales', notes: 'SCB 30 units @ 660 and EBL 25 units @ 703', amount: 37234.84 },
  { id: 'led_p1', date: '2026-07-21', account: 'BROKER', direction: 'OUT', category: 'Securities Purchases', label: 'Securities Purchases', notes: 'CLI 87 kitta @ 456.8, HATHY 83 kitta @ 765, HRL 172 kitta @ 645.08', amount: 215033.46 },
  { id: 'led_s2', date: '2026-07-21', account: 'BROKER', direction: 'IN', category: 'Securities Sales', label: 'Securities Sales', notes: 'CIT 50 kitta @ 1717, NHPC 330 kitta @ 282, NRN 50 kitta @ 1500', amount: 253910 },
  { id: 'led_s3', date: '2026-07-27', account: 'BROKER', direction: 'IN', category: 'Securities Sales', label: 'Securities Sales', notes: 'HRL 86 kitta @ 620', amount: 53320 },
  { id: 'led_w3', date: '2026-07-31', account: 'BANK', direction: 'OUT', category: 'Investor Withdrawal', label: 'Investor Withdrawal', notes: 'Shubhechchha Dallakoti — all outstanding shares (1000.47 units) removed from Investor Data @ 9.01 NAV', amount: 9003 },
  { id: 'led_f2', date: '2026-07-31', account: 'BANK', direction: 'OUT', category: 'Miscellaneous Expense', label: 'Miscellaneous Expenses', notes: 'Bank-to-bank transfer fee', amount: 10 },
  { id: 'led_s4', date: '2026-07-31', account: 'BROKER', direction: 'IN', category: 'Securities Sales', label: 'Securities Sales', notes: 'ICFC 50 kitta @ 607', amount: 30350 },
  { id: 'led_s5', date: '2026-08-03', account: 'BROKER', direction: 'IN', category: 'Securities Sales', label: 'Securities Sales', notes: 'EBL 5 kitta @ 729', amount: 3631.33 },
  { id: 'led_s6', date: '2026-08-05', account: 'BROKER', direction: 'IN', category: 'Securities Sales', label: 'Securities Sales', notes: 'CREST 3 kitta @ 1178, GBIME 180 kitta @ 261.5, HATHY 83 kitta @ 700, SMHL 2 kitta @ 492', amount: 109285.54 },
  { id: 'led_p2', date: '2026-08-06', account: 'BROKER', direction: 'OUT', category: 'Securities Purchases', label: 'Securities Purchases', notes: 'NICA 200 kitta @ 330', amount: 66252.7 },
  { id: 'led_s7', date: '2026-07-28', account: 'BROKER', direction: 'IN', category: 'Securities Sales', label: 'Securities Sales', notes: 'HRL 86 kitta @ 602', amount: 51772 },
]

// STEP 5 (overhaul): fund-level records only — no investorUid / status /
// exitPrice. "Decision Making" mirrors the workbook ("Individual" on every
// seeded row). Total = quantity × entryPrice is always derived (tradeTotal()).
const SEED_TRADES: Trade[] = [
  { id: 'trd_1', date: '2026-02-03', manager: 'Swaraj', decisionMaking: 'Individual', symbol: 'NLIC', sector: 'LIFE INSURANCE', side: 'BUY', quantity: 198, entryPrice: 765.5, takeProfit: 900, stopLoss: 725, riskReward: 3, notes: 'Highest market share in Life Insurance with strong fundamentals; technically at strong support with rising volume.' },
  { id: 'trd_2', date: '2026-03-10', manager: 'Swaraj', decisionMaking: 'Individual', symbol: 'SICL', sector: 'NON-LIFE INSURANCE', side: 'BUY', quantity: 330, entryPrice: 640, takeProfit: 770, stopLoss: 550, riskReward: 2, notes: 'Leading non-life insurer at a good support region.' },
  { id: 'trd_3', date: '2026-03-17', manager: 'Animesh', decisionMaking: 'Individual', symbol: 'RSDC', sector: 'MICROFINANCE', side: 'BUY', quantity: 100, entryPrice: 671.5, takeProfit: 790, stopLoss: 620, notes: 'Seasonality bet on the microfinance sector.' },
  { id: 'trd_4', date: '2026-04-10', manager: 'Swaraj', decisionMaking: 'Individual', symbol: 'SCB', sector: 'COMMERCIAL BANKING', side: 'BUY', quantity: 100, entryPrice: 649, takeProfit: 730, stopLoss: 615, riskReward: 2, notes: 'Different business model — short-term lending focus, higher NIM, low NPL, conservative provisioning.' },
  { id: 'trd_5', date: '2026-06-04', manager: 'Swaraj', decisionMaking: 'Individual', symbol: 'SICL', sector: 'LIFE INSURANCE', side: 'SELL', quantity: 30, entryPrice: 660, notes: 'Partial profit booking.' },
  { id: 'trd_6', date: '2026-06-08', manager: 'Swaraj', decisionMaking: 'Individual', symbol: 'NLIC', sector: 'LIFE INSURANCE', side: 'BUY', quantity: 52, entryPrice: 765, takeProfit: 900, stopLoss: 725, notes: 'Add-on at support with volume confirmation.' },
  { id: 'trd_7', date: '2026-06-30', manager: 'Milan', decisionMaking: 'Individual', symbol: 'NRN', sector: 'INVESTMENT', side: 'BUY', quantity: 20, entryPrice: 1400, takeProfit: 1500, stopLoss: 1300, notes: 'Floorsheet momentum seen.' },
  { id: 'trd_8', date: '2026-06-30', manager: 'Milan', decisionMaking: 'Individual', symbol: 'CITY', sector: 'HOTELS & TOURISM', side: 'BUY', quantity: 100, entryPrice: 400, takeProfit: 450, stopLoss: 380, notes: 'Floorsheet momentum seen.' },
  { id: 'trd_9', date: '2026-07-06', manager: 'Swaraj', decisionMaking: 'Individual', symbol: 'CBBL', sector: 'MICROFINANCE', side: 'BUY', quantity: 26, entryPrice: 910, takeProfit: 975, stopLoss: 850, notes: 'Strong microfinance company with high dividend capacity; capturing post-monetary-policy momentum.' },
  { id: 'trd_10', date: '2026-07-06', manager: 'Prachin', decisionMaking: 'Individual', symbol: 'CIT', sector: 'INVESTMENT', side: 'BUY', quantity: 30, entryPrice: 1700, takeProfit: 1760, stopLoss: 1650, notes: 'Good technical position seen.' },
]

function buildSeedState(): FundState {
  // Ledger balances from the seeded journal (workbook I99 / J99).
  const bankBalance = SEED_LEDGER
    .filter((e) => e.account === 'BANK')
    .reduce((a, e) => a + (e.direction === 'OUT' ? -e.amount : e.amount), 0)
  const brokerBalance = SEED_LEDGER
    .filter((e) => e.account === 'BROKER')
    .reduce((a, e) => a + (e.direction === 'OUT' ? -e.amount : e.amount), 0)

  const investors: Investor[] = []
  const txns: InvestorTxn[] = []
  const now = new Date().toISOString()

  KGF_INVESTOR_REGISTRY.forEach((row, idx) => {
    const id = `inv_seed_${row.sn}`
    const kgfUid = `KGF-${String(row.sn).padStart(3, '0')}`
    // Strict rule upkeep: shares = NAV-based amount ÷ entry NAV (6dp) — the
    // workbook column I formula =G/H. The watermark (actual money raised) can
    // differ from the NAV-based amount for legacy rows — it rides on the
    // initial journal row's cash amount AND a watermarkOverride (manual value
    // wins) so edits can never drift the high-water mark.
    const shares = round6(row.amount / row.entryNav)
    const legacyWatermark = Math.abs(row.wm - row.amount) > 0.005
    // Demo credentials:
    //   KGF-001 → kgf12345 (ready to explore)
    //   KGF-002 → Temp4567 (triggers the forced password change)
    const isOne = row.sn === 1
    const isTwo = row.sn === 2
    investors.push({
      id,
      kgfUid,
      name: row.name,
      phone: row.phone,
      email: row.email,
      affiliation: row.affiliation,
      entryDate: row.entryDate, // historical record — never reset by a fee
      investmentAmount: row.amount,
      // Strict rule upkeep: entryNav = amount ÷ shares (the workbook's H).
      entryNav: averageEntryNav(row.amount, shares, row.entryNav),
      shares,
      // Legacy rows: the watermark (money actually raised) is authoritative.
      ...(legacyWatermark ? { watermarkOverride: row.wm } : {}),
      passwordHash: hashPassword(isOne ? 'kgf12345' : isTwo ? 'Temp4567' : 'Welcome23'),
      mustChangePassword: !isOne,
      createdAt: now,
    })
    txns.push({
      id: `txn_seed_${row.sn}`,
      investorId: id,
      date: row.entryDate,
      type: 'DEPOSIT',
      kind: 'initial',
      // Cash raised = watermark; cost basis = NAV-based amount. The journal
      // carries both exactly like the workbook (J = money, G = shares × NAV).
      amount: row.wm,
      sharesDelta: shares,
      costDelta: row.amount,
      fundDelta: 0,
      navAtTxn: row.entryNav,
      note: `Initial entry (INVESTOR DATA SN ${row.sn}; entry NAV ${row.entryNav})`,
    })
  })

  const totalShares = investors.reduce((a, i) => a + i.shares, 0)

  // Manual MARKET VALUE OF EQUITY INVESTMENTS chosen so the fund seeds to the
  // workbook's exact NAV/share 8.966388753 (displays Rs 8.97):
  //   Net Asset = portfolio + bank + broker − remaining mgt fee (payable)
  //   = 1,086,622.00 + 83,871.94 + 412,798.87 − 12,242.60 = 1,571,050.21
  const targetNavPerShare = KGF_LATEST_NAV
  const portfolioValue = round2(
    targetNavPerShare * totalShares - bankBalance - brokerBalance + SEED_REMAINING_MGT_FEE
  )

  return {
    investors,
    txns,
    trades: SEED_TRADES,
    ledger: SEED_LEDGER,
    feeEvents: [], // STEP 5: no fee deducted in the seed — accrual starts clean
    performanceFeeEvents: [], // FEATURE: no crystallization run yet on a fresh seed
    signUpRequests: [], // SPEC UPDATE: no sign-up requests on a fresh seed
    systemLogs: [], // STEP 6: audit trail starts empty on a fresh seed
    fundRequests: [], // STEP 6 overhaul: no investor requests on a fresh seed
    supportTickets: [], // STEP 6 overhaul: no support tickets on a fresh seed
    socialLinks: SEED_SOCIAL_LINKS, // FEATURE: admin-managed official socials
    teamMembers: [], // SPEC UPDATE (onboarding): admin adds the real team via the Dashboard
    settings: {
      portfolioValue,
      benchmarkReturn: 1.33, // legacy manual benchmark (not used by Alpha)
      sectors: [...DEFAULT_SECTORS],
      // SN 86 (Bikram Timalsina (2)) is the highest workbook serial.
      nextUidNumber: 87,
      penaltyWindowDays: 180, // STEP 4: exit-load window — 6 months, per spec example
      managementFeePct: DEFAULT_MANAGEMENT_FEE_PCT, // STEP 5: 2% p.a. per spec
      feeTrackingStart: FEE_TRACKING_START, // STEP 5: ledger opening day
      feeAccruedThrough: null, // STEP 5: nothing deducted yet
      // FEATURE (market data): workbook "IMPORTANT DATA" values — the opening
      // index seeds LOCKED so the fiscal-year figure cannot drift by accident.
      nepseOpeningIndex: SEED_NEPSE_OPENING_INDEX,
      nepseOpeningIndexLocked: true,
      latestNepseIndex: SEED_NEPSE_LATEST_INDEX,
      fyOpeningNav: SEED_FY_OPENING_NAV,
      // Workbook NAV-formula components: the remaining management fee is the
      // one outstanding liability (Dashboard G50 "Less: Remaining Management
      // Fee"); receivables / other assets are 0 as recorded.
      cashDividendReceivables: 0,
      otherAssets: 0,
      payables: SEED_REMAINING_MGT_FEE,
      fyOpeningNavLocked: true,
      stockPrices: {},
      bankQrPayload: 'KGF|EBL|0012345678|KING\'S GROWTH FUND',
      bankAccountName: "King's Growth Fund",
      bankAccountNumber: '0012345678',
      bankName: 'EBL',
      // SPEC UPDATE (onboarding) — sign-up landing content starts empty.
      kgfContactNumber: '',
      prospectusPdf: null,
      // FEATURE — editable performance fee rate (spec default 15) + manual
      // Inter Bank Transaction Fee (replaces the hardcoded NPR 10).
      performanceFeeRatePct: KGF_DEFAULT_PERFORMANCE_FEE_RATE_PCT,
      withdrawalTxFee: 10,
      // SPEC UPDATE (requirement 1) — editable sign-up content starts EMPTY:
      // the built-in verbatim agreement / subtitle apply; the post-submit
      // message defaults to the required "team will soon contact you…" copy.
      signupAgreementContent: '',
      signupFormIntro: '',
      signupPostSubmitMessage: DEFAULT_POST_SUBMIT_MESSAGE,
    },
  }
}

/**
 * The fund's boot state — the workbook, verbatim. The store initializes with
 * this so the Dashboard reproduces the Performance_Fee_NAV_Calculation workbook
 * exactly (85 investors, NAV 8.966388753 → 8.97, ROI 1.20%, Alpha 1.14%).
 */
export const seedState: FundState = buildSeedState()

/**
 * Clean-start factory (regression-test fixture): ZERO data — no investors, no
 * Money History rows, no trades, no ledger journal, no requests, tickets, fee
 * events or logs. Every money figure boots at 0 and the performance formulas
 * render 0.00% (metrics.ts guards every zero denominator).
 *
 * Kept as functional CONFIGURATION (not data): the 2% p.a. management-fee
 * policy, the 180-day exit-load window and the default sector list — these
 * are the fund's operating rules, editable by the admin in the UI.
 */
export function createEmptyState(): FundState {
  return {
    investors: [],
    txns: [],
    trades: [],
    ledger: [],
    feeEvents: [],
    performanceFeeEvents: [],
    signUpRequests: [],
    systemLogs: [],
    fundRequests: [],
    supportTickets: [],
    socialLinks: [],
    teamMembers: [], // SPEC UPDATE (onboarding): sign-up landing team showcase
    settings: {
      portfolioValue: 0,
      benchmarkReturn: 0,
      sectors: [...DEFAULT_SECTORS],
      nextUidNumber: 1, // the first real investor becomes KGF-001
      penaltyWindowDays: 180,
      managementFeePct: DEFAULT_MANAGEMENT_FEE_PCT,
      // Fee accrual arms from today — nothing exists to charge yet.
      feeTrackingStart: new Date().toISOString().slice(0, 10),
      feeAccruedThrough: null,
      // Market data starts at 0 and UNLOCKED — the admin enters the real
      // fiscal-year values (NEPSE opening index, FY opening NAV) and locks.
      nepseOpeningIndex: 0,
      nepseOpeningIndexLocked: false,
      latestNepseIndex: 0,
      fyOpeningNav: 0,
      // SPEC UPDATE — new NAV-formula / analysis fields start empty.
      cashDividendReceivables: 0,
      otherAssets: 0,
      payables: 0,
      fyOpeningNavLocked: false,
      stockPrices: {},
      bankQrPayload: '',
      // Empty until the admin configures Accounts → Bank Account — the
      // onboarding Step 3 then falls back to the designated agreement details.
      bankAccountName: '',
      bankAccountNumber: '',
      bankName: '',
      // SPEC UPDATE (onboarding) — sign-up landing content starts empty.
      kgfContactNumber: '',
      prospectusPdf: null,
      performanceFeeRatePct: KGF_DEFAULT_PERFORMANCE_FEE_RATE_PCT,
      withdrawalTxFee: 10,
      signupAgreementContent: '',
      signupFormIntro: '',
      signupPostSubmitMessage: DEFAULT_POST_SUBMIT_MESSAGE,
    },
  }
}
