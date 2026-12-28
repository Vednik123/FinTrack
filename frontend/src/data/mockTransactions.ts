import type { ActivityPoint, Transaction } from '@/types'
import { toISODate } from '@/lib/utils'

function mulberry32(seed: number) {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const AMOUNTS = [
  1250, 1999, 2400, 2750, 3200, 3750, 4250, 5000, 6400, 7200, 7800, 8900, 9250, 12400, 15600, 18000,
  22500, 27800, 31250, 36400, 42750, 48900, 56200, 63000, 71500, 84000,
]

const BANK_DESCRIPTIONS = [
  'NEFT CR-ACME INDUSTRIES-INV 2041',
  'UPI COLLECTION-RAZORPAY SETTLEMENT',
  'IMPS VENDOR PAYOUT-REF 405612',
  'RTGS VENDOR SETTLEMENT',
  'GST CHALLAN PAYMENT',
  'SALARY DISBURSEMENT DEC 2026',
  'CARD SETTLEMENT BATCH',
  'BANK CHARGES-Q3',
  'INTEREST CREDIT-SAVINGS',
  'FD INTEREST CREDIT',
  'NEFT DR-VENDOR PAYMENT',
  'QR COLLECTION BATCH',
]

const INTERNAL_DESCRIPTIONS = [
  'Invoice INV-2041 settlement',
  'Payment gateway settlement',
  'Vendor payout — batch 118',
  'Vendor settlement — RTGS',
  'GST remittance — Dec 2026',
  'Payroll disbursement — Dec 2026',
  'Card acquiring settlement',
  'Bank charges ledger posting',
  'Interest income — savings',
  'FD interest accrual',
  'Vendor payment — AP run 42',
  'QR collections — daily batch',
]

type CaseKind =
  | 'MATCHED'
  | 'AMOUNT_MISMATCH'
  | 'DATE_MISMATCH'
  | 'MISSING_IN_INTERNAL'
  | 'MISSING_IN_BANK'
  | 'DUPLICATE'

const CASE_PLAN: CaseKind[] = [
  ...Array.from({ length: 60 }, () => 'MATCHED' as const),
  ...Array.from({ length: 5 }, () => 'AMOUNT_MISMATCH' as const),
  ...Array.from({ length: 3 }, () => 'DATE_MISMATCH' as const),
  ...Array.from({ length: 2 }, () => 'MISSING_IN_INTERNAL' as const),
  ...Array.from({ length: 2 }, () => 'MISSING_IN_BANK' as const),
  ...Array.from({ length: 2 }, () => 'DUPLICATE' as const),
]

const AMOUNT_DELTAS = [120, 250, 300, 450, 500, -150, -200, -400]

const pad = (value: number) => String(value).padStart(3, '0')

function buildTransactions(): Transaction[] {
  const rand = mulberry32(20261228)
  const rows: Transaction[] = []
  let bankSequence = 0
  let referenceSequence = 0

  const nextBankId = () => `TXN${pad(++bankSequence)}`
  const nextReferenceId = () => `REF${pad(++referenceSequence)}`
  const pick = <T,>(items: readonly T[]) => items[Math.floor(rand() * items.length)]

  CASE_PLAN.forEach((kind, index) => {
    const accountId = `ACC${101 + (index % 40)}`
    const amount = pick(AMOUNTS)
    const day = 1 + Math.floor(rand() * 24)
    const date = `2026-12-${String(day).padStart(2, '0')}`
    const runId = index % 8 === 0 ? 'RUN-2040' : 'RUN-2041'
    const descriptionIndex = Math.floor(rand() * BANK_DESCRIPTIONS.length)
    const currency = 'INR'
    const bankDescription = `${BANK_DESCRIPTIONS[descriptionIndex]}`
    const internalDescription = `${INTERNAL_DESCRIPTIONS[descriptionIndex]}`

    switch (kind) {
      case 'MATCHED': {
        const bankId = nextBankId()
        const referenceId = nextReferenceId()
        rows.push(
          { id: bankId, accountId, source: 'BANK', amount, currency, date, description: bankDescription, status: 'MATCHED', runId },
          { id: referenceId, accountId, source: 'INTERNAL', amount, currency, date, description: internalDescription, status: 'MATCHED', runId },
        )
        break
      }
      case 'AMOUNT_MISMATCH': {
        const bankId = nextBankId()
        const referenceId = nextReferenceId()
        const delta = pick(AMOUNT_DELTAS)
        const internalAmount = Math.max(99, amount + delta)
        rows.push(
          { id: bankId, accountId, source: 'BANK', amount, currency, date, description: bankDescription, status: 'AMOUNT_MISMATCH', runId },
          { id: referenceId, accountId, source: 'INTERNAL', amount: internalAmount, currency, date, description: internalDescription, status: 'AMOUNT_MISMATCH', runId },
        )
        break
      }
      case 'DATE_MISMATCH': {
        const bankId = nextBankId()
        const referenceId = nextReferenceId()
        const postedDay = Math.min(28, day + 2 + Math.floor(rand() * 3))
        const internalDate = `2026-12-${String(postedDay).padStart(2, '0')}`
        rows.push(
          { id: bankId, accountId, source: 'BANK', amount, currency, date, description: bankDescription, status: 'DATE_MISMATCH', runId },
          { id: referenceId, accountId, source: 'INTERNAL', amount, currency, date: internalDate, description: internalDescription, status: 'DATE_MISMATCH', runId },
        )
        break
      }
      case 'MISSING_IN_INTERNAL': {
        rows.push({
          id: nextBankId(),
          accountId,
          source: 'BANK',
          amount,
          currency,
          date,
          description: bankDescription,
          status: 'MISSING_IN_INTERNAL',
          runId,
        })
        break
      }
      case 'MISSING_IN_BANK': {
        rows.push({
          id: nextReferenceId(),
          accountId,
          source: 'INTERNAL',
          amount,
          currency,
          date,
          description: internalDescription,
          status: 'MISSING_IN_BANK',
          runId,
        })
        break
      }
      case 'DUPLICATE': {
        const bankId = nextBankId()
        const referenceId = nextReferenceId()
        rows.push(
          { id: bankId, accountId, source: 'BANK', amount, currency, date, description: bankDescription, status: 'DUPLICATE', runId },
          { id: bankId, accountId, source: 'BANK', amount, currency, date, description: bankDescription, status: 'DUPLICATE', runId },
          { id: referenceId, accountId, source: 'INTERNAL', amount, currency, date, description: internalDescription, status: 'DUPLICATE', runId },
        )
        break
      }
    }
  })

  // Records from the run that is still processing.
  for (let index = 0; index < 4; index += 1) {
    const source = index % 2 === 0 ? 'BANK' : 'INTERNAL'
    const descriptionIndex = Math.floor(rand() * BANK_DESCRIPTIONS.length)
    rows.push({
      id: source === 'BANK' ? nextBankId() : nextReferenceId(),
      accountId: `ACC${101 + ((index * 7) % 40)}`,
      source,
      amount: pick(AMOUNTS),
      currency: 'INR',
      date: '2026-12-28',
      description: source === 'BANK' ? BANK_DESCRIPTIONS[descriptionIndex] : INTERNAL_DESCRIPTIONS[descriptionIndex],
      status: 'PENDING',
      runId: 'RUN-2037',
    })
  }

  return rows.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date)
    if (a.id !== b.id) return a.id.localeCompare(b.id)
    return a.source === 'BANK' ? -1 : 1
  })
}

function buildActivitySeries(): ActivityPoint[] {
  const rand = mulberry32(4117)
  const end = new Date(2026, 11, 28)
  const points: ActivityPoint[] = []

  for (let offset = 29; offset >= 0; offset -= 1) {
    const day = new Date(end.getFullYear(), end.getMonth(), end.getDate() - offset)
    const weekday = day.getDay()
    const weekend = weekday === 0 || weekday === 6
    const growth = 1 + (29 - offset) * 0.006
    const base = (weekend ? 860 : 1680) * growth
    const bank = Math.round(base + (rand() - 0.5) * 360)
    const internal = Math.round(bank * (0.95 + rand() * 0.07))
    points.push({ date: toISODate(day), bank, internal })
  }

  return points
}

export const mockTransactions: Transaction[] = buildTransactions()

export const activitySeries: ActivityPoint[] = buildActivitySeries()

/** Headline figures for the current month across all reconciliation runs. */
export const dashboardMetrics = {
  totalTransactions: 24856,
  totalTransactionsChange: 12.8,
  matchedTransactions: 22410,
  matchRate: 90.17,
  discrepancies: 1842,
  discrepancyRate: 7.41,
}
