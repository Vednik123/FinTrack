import type {
  ReconciliationOptions,
  ReconciliationResult,
  ReconciliationResultStatus,
} from '@/types'
import { toISODate } from './utils'
import { getRowValue, type CsvRow } from './csv'

export const BANK_COLUMNS = [
  'transactionReference',
  'accountNumber',
  'amount',
  'currency',
  'transactionDate',
] as const

export const INTERNAL_COLUMNS = [
  'transactionReference',
  'accountNumber',
  'amount',
  'currency',
  'transactionDate',
] as const

export interface RawRecord {
  id: string
  accountId: string
  amount: number
  currency: string
  date: string
  description: string
}

export interface ParsedRecords {
  records: RawRecord[]
  skipped: number
}

export function findMissingColumns(headers: string[], required: readonly string[]) {
  const normalize = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  const present = new Set(headers.map(normalize))
  return required.filter((column) => !present.has(normalize(column)))
}

function normalizeDate(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value

  const dayFirst = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (dayFirst) {
    const [, day, month, year] = dayFirst
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  }

  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime())) return toISODate(parsed)
  return null
}

function parseAmount(raw: string | undefined): number | null {
  if (raw == null) return null
  const cleaned = raw.replace(/[₹,\s]/g, '')
  if (cleaned === '') return null
  const value = Number(cleaned)
  return Number.isFinite(value) ? value : null
}

export function parseRecords(rows: CsvRow[], idColumn: string): ParsedRecords {
  const records: RawRecord[] = []
  let skipped = 0

  for (const row of rows) {
    const id = getRowValue(row, idColumn)?.trim()
    const accountId = getRowValue(row, 'accountNumber')?.trim()
    const amount = parseAmount(getRowValue(row, 'amount'))
    const date = normalizeDate(getRowValue(row, 'transactionDate') ?? '')
    const currency = (getRowValue(row, 'currency')?.trim() || 'INR').toUpperCase()
    const description = getRowValue(row, 'description')?.trim() || ''

    if (!id || !accountId || amount == null || !date) {
      skipped += 1
      continue
    }

    records.push({ id, accountId, amount, currency, date, description })
  }

  return { records, skipped }
}

export interface ReconciliationSummary {
  totalBank: number
  totalInternal: number
  comparisons: number
  matched: number
  amountMismatch: number
  dateMismatch: number
  reviewRequired: number
  missingInBank: number
  missingInInternal: number
  duplicates: number
}

export interface ReconcileOutput {
  results: ReconciliationResult[]
  summary: ReconciliationSummary
}

const DAY_MS = 86_400_000

function daysBetween(a: string, b: string) {
  return Math.abs(Date.parse(`${a}T00:00:00`) - Date.parse(`${b}T00:00:00`)) / DAY_MS
}

function findDuplicateIndexes(records: RawRecord[]) {
  const seen = new Set<string>()
  const duplicates: number[] = []
  records.forEach((record, index) => {
    const key = `${record.accountId}|${record.amount}|${record.date}|${record.currency}`
    if (seen.has(key)) duplicates.push(index)
    else seen.add(key)
  })
  return duplicates
}

export function reconcile(
  bankRecords: RawRecord[],
  internalRecords: RawRecord[],
  options: ReconciliationOptions,
  runId: string,
): ReconcileOutput {
  const { criteria, dateToleranceDays, amountTolerance } = options

  const amountClose = (a: number, b: number) => Math.abs(a - b) <= amountTolerance + 1e-6
  const datesClose = (a: string, b: string) => daysBetween(a, b) <= dateToleranceDays
  const currencyClose = (a: string, b: string) => !criteria.currency || a === b

  const matchesCriteria = (bank: RawRecord, internal: RawRecord) =>
    (!criteria.accountId || bank.accountId === internal.accountId) &&
    (!criteria.amount || amountClose(bank.amount, internal.amount)) &&
    currencyClose(bank.currency, internal.currency) &&
    (!criteria.date || datesClose(bank.date, internal.date))

  const duplicateBank = findDuplicateIndexes(bankRecords)
  const duplicateInternal = findDuplicateIndexes(internalRecords)
  const duplicateBankSet = new Set(duplicateBank)
  const duplicateInternalSet = new Set(duplicateInternal)

  const primaryBank = bankRecords.map((_, index) => index).filter((index) => !duplicateBankSet.has(index))
  const primaryInternal = internalRecords.map((_, index) => index).filter((index) => !duplicateInternalSet.has(index))

  const results: ReconciliationResult[] = []
  const usedInternal = new Set<number>()

  const pushResult = (
    bank: RawRecord | null,
    internal: RawRecord | null,
    status: ReconciliationResultStatus,
  ) => {
    const bankAmount = bank?.amount ?? null
    const internalAmount = internal?.amount ?? null
    results.push({
      id: `${runId}-RES-${String(results.length + 1).padStart(3, '0')}`,
      runId,
      accountId: bank?.accountId ?? internal?.accountId ?? '—',
      bankTransactionId: bank?.id ?? null,
      internalReferenceId: internal?.id ?? null,
      bankAmount,
      internalAmount,
      bankDate: bank?.date ?? null,
      internalDate: internal?.date ?? null,
      bankDescription: bank?.description ?? null,
      internalDescription: internal?.description ?? null,
      currency: bank?.currency ?? internal?.currency ?? 'INR',
      status,
      difference: (bankAmount ?? 0) - (internalAmount ?? 0),
    })
  }

  // Pass 1 — exact matches on the selected criteria.
  const unmatchedBank: number[] = []
  for (const bankIndex of primaryBank) {
    const bank = bankRecords[bankIndex]
    const candidateIndex = primaryInternal.find(
      (internalIndex) => !usedInternal.has(internalIndex) && matchesCriteria(bank, internalRecords[internalIndex]),
    )
    if (candidateIndex !== undefined) {
      usedInternal.add(candidateIndex)
      pushResult(bank, internalRecords[candidateIndex], 'MATCHED')
    } else {
      unmatchedBank.push(bankIndex)
    }
  }

  // Pass 2 — same account but differing amount/date: classify the mismatch.
  for (const bankIndex of unmatchedBank) {
    const bank = bankRecords[bankIndex]
    let candidateIndex: number | undefined

    if (criteria.accountId) {
      for (const internalIndex of primaryInternal) {
        if (usedInternal.has(internalIndex)) continue
        const internal = internalRecords[internalIndex]
        if (internal.accountId !== bank.accountId) continue
        if (!currencyClose(bank.currency, internal.currency)) continue
        candidateIndex = internalIndex
        const differs =
          (criteria.amount && !amountClose(bank.amount, internal.amount)) ||
          (criteria.date && !datesClose(bank.date, internal.date))
        if (differs) break
      }
    }

    if (candidateIndex !== undefined) {
      usedInternal.add(candidateIndex)
      const internal = internalRecords[candidateIndex]
      const status: ReconciliationResultStatus =
        criteria.amount && !amountClose(bank.amount, internal.amount) ? 'AMOUNT_MISMATCH' : 'DATE_MISMATCH'
      pushResult(bank, internal, status)
    } else {
      pushResult(bank, null, 'MISSING_IN_INTERNAL')
    }
  }

  // Remaining internal records have no bank counterpart.
  for (const internalIndex of primaryInternal) {
    if (usedInternal.has(internalIndex)) continue
    pushResult(null, internalRecords[internalIndex], 'MISSING_IN_BANK')
  }

  // Duplicate rows in the bank file.
  for (const bankIndex of duplicateBank) {
    const bank = bankRecords[bankIndex]
    const candidateIndex = primaryInternal.find(
      (internalIndex) => !usedInternal.has(internalIndex) && matchesCriteria(bank, internalRecords[internalIndex]),
    )
    if (candidateIndex !== undefined) {
      usedInternal.add(candidateIndex)
      pushResult(bank, internalRecords[candidateIndex], 'DUPLICATE')
    } else {
      pushResult(bank, null, 'DUPLICATE')
    }
  }

  // Duplicate rows in the internal file.
  for (const internalIndex of duplicateInternal) {
    pushResult(null, internalRecords[internalIndex], 'DUPLICATE')
  }

  results.sort((a, b) => {
    const account = a.accountId.localeCompare(b.accountId, undefined, { numeric: true })
    if (account !== 0) return account
    return (a.bankTransactionId ?? '').localeCompare(b.bankTransactionId ?? '')
  })

  const count = (status: ReconciliationResultStatus) => results.filter((result) => result.status === status).length

  const summary: ReconciliationSummary = {
    totalBank: results.filter((result) => result.bankTransactionId !== null).length,
    totalInternal: results.filter((result) => result.internalReferenceId !== null).length,
    comparisons: results.length,
    matched: count('MATCHED'),
    amountMismatch: count('AMOUNT_MISMATCH'),
    dateMismatch: count('DATE_MISMATCH'),
    reviewRequired: count('REVIEW_REQUIRED'),
    missingInBank: count('MISSING_IN_BANK'),
    missingInInternal: count('MISSING_IN_INTERNAL'),
    duplicates: count('DUPLICATE'),
  }

  return { results, summary }
}

export function summarizeResults(results: ReconciliationResult[]): Omit<ReconciliationSummary, 'comparisons'> {
  const count = (status: ReconciliationResultStatus) => results.filter((result) => result.status === status).length
  return {
    totalBank: results.filter((result) => result.bankTransactionId !== null).length,
    totalInternal: results.filter((result) => result.internalReferenceId !== null).length,
    matched: count('MATCHED'),
    amountMismatch: count('AMOUNT_MISMATCH'),
    dateMismatch: count('DATE_MISMATCH'),
    reviewRequired: count('REVIEW_REQUIRED'),
    missingInBank: count('MISSING_IN_BANK'),
    missingInInternal: count('MISSING_IN_INTERNAL'),
    duplicates: count('DUPLICATE'),
  }
}
