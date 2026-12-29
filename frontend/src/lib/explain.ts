import type { ReconciliationStatus } from '@/types'
import { formatCurrency, formatDate } from '@/lib/utils'

export type ExplanationTone = 'success' | 'warning' | 'info' | 'danger' | 'neutral'

export interface ExplainInput {
  status: ReconciliationStatus
  bankAmount: number | null
  internalAmount: number | null
  bankDate?: string | null
  internalDate?: string | null
  currency: string
}

export interface Explanation {
  tone: ExplanationTone
  text: string
}

function daysApart(a?: string | null, b?: string | null) {
  if (!a || !b) return null
  return Math.round(Math.abs(Date.parse(`${a}T00:00:00`) - Date.parse(`${b}T00:00:00`)) / 86_400_000)
}

/** Plain-language explanation of a reconciliation outcome, shared by the comparison and discrepancy drawers. */
export function explainDifference(input: ExplainInput): Explanation {
  const { status, bankAmount, internalAmount, bankDate, internalDate, currency } = input

  switch (status) {
    case 'MATCHED':
      return {
        tone: 'success',
        text: 'All compared fields agree between the bank statement and the internal ledger. No action is required.',
      }
    case 'AMOUNT_MISMATCH': {
      if (bankAmount === null || internalAmount === null) {
        return { tone: 'warning', text: 'The amount could not be compared because one side is incomplete.' }
      }
      const gap = Math.abs(internalAmount - bankAmount)
      const direction = internalAmount > bankAmount ? 'higher' : 'lower'
      return {
        tone: 'warning',
        text: `The internal ledger is ${formatCurrency(gap, currency)} ${direction} than the bank amount: ${formatCurrency(bankAmount, currency)} in the bank statement against ${formatCurrency(internalAmount, currency)} internally.`,
      }
    }
    case 'DATE_MISMATCH': {
      const days = daysApart(bankDate, internalDate)
      return {
        tone: 'info',
        text: `Amounts agree, but the bank value date (${bankDate ? formatDate(bankDate) : '—'}) and the internal posting date (${internalDate ? formatDate(internalDate) : '—'}) are ${days ?? 'several'} day${days === 1 ? '' : 's'} apart.`,
      }
    }
    case 'REVIEW_REQUIRED':
      return {
        tone: 'warning',
        text: 'This record requires manual review because the available transaction details do not meet the reconciliation matching criteria.',
      }
    case 'MISSING_IN_INTERNAL':
      return {
        tone: 'danger',
        text: `The bank statement includes ${formatCurrency(bankAmount ?? 0, currency)} on ${bankDate ? formatDate(bankDate) : 'an unknown date'}, but no matching entry exists in the internal ledger.`,
      }
    case 'MISSING_IN_BANK':
      return {
        tone: 'danger',
        text: `The internal ledger records ${formatCurrency(internalAmount ?? 0, currency)} on ${internalDate ? formatDate(internalDate) : 'an unknown date'}, but no matching transaction was found in the bank statement.`,
      }
    case 'DUPLICATE':
      return {
        tone: 'neutral',
        text: 'The same account, amount and date combination appears more than once in the source files, so this line is treated as a duplicate.',
      }
    case 'PENDING':
      return {
        tone: 'info',
        text: 'This record belongs to a run that has not finished processing yet. Results will be available once matching completes.',
      }
  }
}
