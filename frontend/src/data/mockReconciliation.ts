import type {
  Discrepancy,
  ReconciliationResult,
  ReconciliationResultStatus,
  ReconciliationRun,
} from '@/types'

export const BASE_RUN_ID = 'RUN-2041'

export const mockRuns: ReconciliationRun[] = [
  {
    id: 'RUN-2041',
    bankFile: 'hdfc_statement_dec.csv',
    internalFile: 'internal_ledger_dec.csv',
    totalRecords: 4812,
    matched: 4388,
    discrepancies: 424,
    status: 'COMPLETED',
    date: '2026-12-27T18:42:00',
    durationSeconds: 42,
  },
  {
    id: 'RUN-2040',
    bankFile: 'icici_statement_dec.csv',
    internalFile: 'netsuite_export_dec.csv',
    totalRecords: 3946,
    matched: 3612,
    discrepancies: 334,
    status: 'COMPLETED',
    date: '2026-12-24T10:15:00',
    durationSeconds: 36,
  },
  {
    id: 'RUN-2039',
    bankFile: 'axis_statement_w51.csv',
    internalFile: 'internal_ledger_w51.csv',
    totalRecords: 5120,
    matched: 0,
    discrepancies: 0,
    status: 'FAILED',
    date: '2026-12-23T16:08:00',
    durationSeconds: 9,
    note: 'Column "transaction_date" is missing in axis_statement_w51.csv.',
  },
  {
    id: 'RUN-2038',
    bankFile: 'sbi_statement_dec.csv',
    internalFile: 'internal_ledger_dec.csv',
    totalRecords: 4204,
    matched: 3791,
    discrepancies: 413,
    status: 'COMPLETED',
    date: '2026-12-21T09:27:00',
    durationSeconds: 39,
  },
  {
    id: 'RUN-2037',
    bankFile: 'kotak_statement_dec.csv',
    internalFile: 'internal_ledger_dec.csv',
    totalRecords: 3610,
    matched: 0,
    discrepancies: 0,
    status: 'PROCESSING',
    date: '2026-12-28T08:05:00',
    durationSeconds: null,
    note: 'Matching transactions against internal ledger.',
  },
  {
    id: 'RUN-2036',
    bankFile: 'hdfc_statement_nov.csv',
    internalFile: 'internal_ledger_nov.csv',
    totalRecords: 5842,
    matched: 5301,
    discrepancies: 541,
    status: 'COMPLETED',
    date: '2026-11-30T17:50:00',
    durationSeconds: 48,
  },
  {
    id: 'RUN-2035',
    bankFile: 'icici_statement_nov.csv',
    internalFile: 'netsuite_export_nov.csv',
    totalRecords: 4650,
    matched: 4196,
    discrepancies: 454,
    status: 'COMPLETED',
    date: '2026-11-15T14:22:00',
    durationSeconds: 41,
  },
  {
    id: 'RUN-2034',
    bankFile: 'sbi_statement_nov.csv',
    internalFile: 'internal_ledger_nov.csv',
    totalRecords: 5128,
    matched: 4677,
    discrepancies: 451,
    status: 'COMPLETED',
    date: '2026-11-02T11:05:00',
    durationSeconds: 44,
  },
  {
    id: 'RUN-2033',
    bankFile: 'hdfc_statement_oct.csv',
    internalFile: 'internal_ledger_oct.csv',
    totalRecords: 4392,
    matched: 3961,
    discrepancies: 431,
    status: 'COMPLETED',
    date: '2026-10-19T16:40:00',
    durationSeconds: 38,
  },
]

interface ResultSeed {
  accountId: string
  bankId?: string
  internalId?: string
  bankAmount?: number
  internalAmount?: number
  bankDate?: string
  internalDate?: string
  status: ReconciliationResultStatus
  bankDescription?: string
  internalDescription?: string
}

const resultSeeds: ResultSeed[] = [
  { accountId: 'ACC101', bankId: 'TXN001', internalId: 'REF001', bankAmount: 5000, internalAmount: 5000, bankDate: '2026-12-18', internalDate: '2026-12-18', status: 'MATCHED', bankDescription: 'NEFT CR-ACME INDUSTRIES-INV 2041', internalDescription: 'Invoice INV-2041 settlement' },
  { accountId: 'ACC102', bankId: 'TXN002', internalId: 'REF002', bankAmount: 2000, internalAmount: 2500, bankDate: '2026-12-18', internalDate: '2026-12-18', status: 'AMOUNT_MISMATCH', bankDescription: 'UPI COLLECTION-RAZORPAY SETTLEMENT', internalDescription: 'Payment gateway settlement — batch 221' },
  { accountId: 'ACC103', bankId: 'TXN003', bankAmount: 3500, bankDate: '2026-12-19', status: 'MISSING_IN_INTERNAL', bankDescription: 'IMPS VENDOR PAYOUT-REF 405612' },
  { accountId: 'ACC104', bankId: 'TXN004', internalId: 'REF004', bankAmount: 1000, internalAmount: 1000, bankDate: '2026-12-19', internalDate: '2026-12-19', status: 'MATCHED', bankDescription: 'CARD SETTLEMENT BATCH', internalDescription: 'Card acquiring settlement' },
  { accountId: 'ACC105', internalId: 'REF005', internalAmount: 3500, internalDate: '2026-12-19', status: 'MISSING_IN_BANK', internalDescription: 'Vendor payout — batch 118' },
  { accountId: 'ACC106', bankId: 'TXN006', internalId: 'REF006', bankAmount: 2400, internalAmount: 2400, bankDate: '2026-12-12', internalDate: '2026-12-15', status: 'DATE_MISMATCH', bankDescription: 'RTGS VENDOR SETTLEMENT', internalDescription: 'Vendor settlement — RTGS' },
  { accountId: 'ACC107', bankId: 'TXN007', internalId: 'REF007', bankAmount: 12500, internalAmount: 12050, bankDate: '2026-12-08', internalDate: '2026-12-08', status: 'AMOUNT_MISMATCH', bankDescription: 'NEFT CR-MERIDIAN TRADERS-INV 1982', internalDescription: 'Invoice INV-1982 settlement' },
  { accountId: 'ACC108', bankId: 'TXN008', internalId: 'REF008', bankAmount: 7200, internalAmount: 7200, bankDate: '2026-12-14', internalDate: '2026-12-14', status: 'DUPLICATE', bankDescription: 'GST CHALLAN PAYMENT', internalDescription: 'GST remittance — Dec 2026' },
  { accountId: 'ACC109', bankId: 'TXN009', bankAmount: 7800, bankDate: '2026-12-15', status: 'MISSING_IN_INTERNAL', bankDescription: 'NEFT CR-ORBIT SUPPLIES-INV 2053' },
  { accountId: 'ACC110', bankId: 'TXN010', internalId: 'REF010', bankAmount: 18000, internalAmount: 18000, bankDate: '2026-12-11', internalDate: '2026-12-11', status: 'MATCHED', bankDescription: 'RTGS VENDOR SETTLEMENT', internalDescription: 'Vendor settlement — RTGS' },
  { accountId: 'ACC111', bankId: 'TXN011', internalId: 'REF011', bankAmount: 2750, internalAmount: 2750, bankDate: '2026-12-13', internalDate: '2026-12-13', status: 'MATCHED', bankDescription: 'QR COLLECTION BATCH', internalDescription: 'QR collections — daily batch' },
  { accountId: 'ACC112', internalId: 'REF012', internalAmount: 9200, internalDate: '2026-12-16', status: 'MISSING_IN_BANK', internalDescription: 'Vendor payout — batch 121' },
  { accountId: 'ACC113', bankId: 'TXN013', internalId: 'REF013', bankAmount: 6400, internalAmount: 6400, bankDate: '2026-12-09', internalDate: '2026-12-12', status: 'DATE_MISMATCH', bankDescription: 'NEFT DR-VENDOR PAYMENT', internalDescription: 'Vendor payment — AP run 42' },
  { accountId: 'ACC114', bankId: 'TXN014', internalId: 'REF014', bankAmount: 45000, internalAmount: 45000, bankDate: '2026-12-10', internalDate: '2026-12-10', status: 'MATCHED', bankDescription: 'NEFT CR-HORIZON RETAIL-INV 2077', internalDescription: 'Invoice INV-2077 settlement' },
  { accountId: 'ACC115', bankId: 'TXN015', internalId: 'REF015', bankAmount: 3200, internalAmount: 3400, bankDate: '2026-12-17', internalDate: '2026-12-17', status: 'AMOUNT_MISMATCH', bankDescription: 'UPI COLLECTION-RAZORPAY SETTLEMENT', internalDescription: 'Payment gateway settlement — batch 224' },
  { accountId: 'ACC116', bankId: 'TXN016', internalId: 'REF016', bankAmount: 1250, internalAmount: 1250, bankDate: '2026-12-17', internalDate: '2026-12-17', status: 'MATCHED', bankDescription: 'BANK CHARGES-Q3', internalDescription: 'Bank charges ledger posting' },
  { accountId: 'ACC117', bankId: 'TXN017', internalId: 'REF017', bankAmount: 3980, internalAmount: 3980, bankDate: '2026-12-09', internalDate: '2026-12-09', status: 'DUPLICATE', bankDescription: 'NEFT CR-QUANTUM LABS-INV 2091', internalDescription: 'Invoice INV-2091 settlement' },
  { accountId: 'ACC118', bankId: 'TXN018', internalId: 'REF018', bankAmount: 8900, internalAmount: 8900, bankDate: '2026-12-20', internalDate: '2026-12-20', status: 'MATCHED', bankDescription: 'FD INTEREST CREDIT', internalDescription: 'FD interest accrual' },
  { accountId: 'ACC119', bankId: 'TXN019', bankAmount: 4150, bankDate: '2026-12-21', status: 'MISSING_IN_INTERNAL', bankDescription: 'NEFT CR-ORBIT SUPPLIES-INV 2060' },
  { accountId: 'ACC120', bankId: 'TXN020', internalId: 'REF020', bankAmount: 15600, internalAmount: 15600, bankDate: '2026-12-22', internalDate: '2026-12-22', status: 'MATCHED', bankDescription: 'IMPS VENDOR PAYOUT-REF 409933', internalDescription: 'Vendor payout — batch 126' },
]

export const mockReconciliationResults: ReconciliationResult[] = resultSeeds.map((seed, index) => ({
  id: `RES-2041-${String(index + 1).padStart(2, '0')}`,
  runId: BASE_RUN_ID,
  accountId: seed.accountId,
  bankTransactionId: seed.bankId ?? null,
  internalReferenceId: seed.internalId ?? null,
  bankAmount: seed.bankAmount ?? null,
  internalAmount: seed.internalAmount ?? null,
  bankDate: seed.bankDate ?? null,
  internalDate: seed.internalDate ?? null,
  bankDescription: seed.bankDescription ?? null,
  internalDescription: seed.internalDescription ?? null,
  currency: 'INR',
  status: seed.status,
  difference: (seed.bankAmount ?? 0) - (seed.internalAmount ?? 0),
}))

type DiscrepancySeed = Omit<
  Discrepancy,
  'currency' | 'difference' | 'bankTransactionId' | 'internalReferenceId' | 'bankAmount' | 'internalAmount'
> & {
  bankTransactionId?: string
  internalReferenceId?: string
  bankAmount?: number
  internalAmount?: number
}

const discrepancySeeds: DiscrepancySeed[] = [
  { id: 'DISC-1016', runId: 'RUN-2040', accountId: 'ACC124', bankTransactionId: 'TXN041', internalReferenceId: 'REF041', type: 'AMOUNT_MISMATCH', bankAmount: 6400, internalAmount: 6150, bankDate: '2026-12-23', internalDate: '2026-12-23', status: 'OPEN', createdDate: '2026-12-24T10:18:00' },
  { id: 'DISC-1015', runId: 'RUN-2040', accountId: 'ACC127', bankTransactionId: 'TXN044', internalReferenceId: 'REF044', type: 'AMOUNT_MISMATCH', bankAmount: 8900, internalAmount: 8600, bankDate: '2026-12-22', internalDate: '2026-12-22', status: 'UNDER_REVIEW', createdDate: '2026-12-24T10:18:00', resolutionNote: 'Vendor has been asked for a revised invoice covering the ₹300 difference.' },
  { id: 'DISC-1014', runId: 'RUN-2040', accountId: 'ACC131', internalReferenceId: 'REF048', type: 'MISSING_IN_BANK', internalAmount: 2150, internalDate: '2026-12-20', status: 'RESOLVED', createdDate: '2026-12-24T10:18:00', resolutionNote: 'Bank confirmed the credit was posted to a suspense account; reclassified on 26 Dec.' },
  { id: 'DISC-1013', runId: BASE_RUN_ID, accountId: 'ACC102', bankTransactionId: 'TXN002', internalReferenceId: 'REF002', type: 'AMOUNT_MISMATCH', bankAmount: 2000, internalAmount: 2500, bankDate: '2026-12-18', internalDate: '2026-12-18', status: 'OPEN', createdDate: '2026-12-27T18:42:00' },
  { id: 'DISC-1012', runId: BASE_RUN_ID, accountId: 'ACC103', bankTransactionId: 'TXN003', type: 'MISSING_IN_INTERNAL', bankAmount: 3500, bankDate: '2026-12-19', status: 'OPEN', createdDate: '2026-12-27T18:42:00' },
  { id: 'DISC-1011', runId: BASE_RUN_ID, accountId: 'ACC105', internalReferenceId: 'REF005', type: 'MISSING_IN_BANK', internalAmount: 3500, internalDate: '2026-12-19', status: 'OPEN', createdDate: '2026-12-27T18:42:00' },
  { id: 'DISC-1010', runId: BASE_RUN_ID, accountId: 'ACC106', bankTransactionId: 'TXN006', internalReferenceId: 'REF006', type: 'DATE_MISMATCH', bankAmount: 2400, internalAmount: 2400, bankDate: '2026-12-12', internalDate: '2026-12-15', status: 'RESOLVED', createdDate: '2026-12-27T18:42:00', resolutionNote: 'Settlement posted on 15 Dec; the 3-day value date difference is within the vendor SLA.' },
  { id: 'DISC-1009', runId: BASE_RUN_ID, accountId: 'ACC107', bankTransactionId: 'TXN007', internalReferenceId: 'REF007', type: 'AMOUNT_MISMATCH', bankAmount: 12500, internalAmount: 12050, bankDate: '2026-12-08', internalDate: '2026-12-08', status: 'UNDER_REVIEW', createdDate: '2026-12-27T18:42:00', resolutionNote: 'Awaiting vendor credit note for ₹450.00.' },
  { id: 'DISC-1008', runId: BASE_RUN_ID, accountId: 'ACC108', bankTransactionId: 'TXN008', internalReferenceId: 'REF008', type: 'DUPLICATE', bankAmount: 7200, internalAmount: 7200, bankDate: '2026-12-14', internalDate: '2026-12-14', status: 'UNDER_REVIEW', createdDate: '2026-12-27T18:42:00', resolutionNote: 'Checking the bank statement for a repeated challan reference.' },
  { id: 'DISC-1007', runId: BASE_RUN_ID, accountId: 'ACC109', bankTransactionId: 'TXN009', type: 'MISSING_IN_INTERNAL', bankAmount: 7800, bankDate: '2026-12-15', status: 'OPEN', createdDate: '2026-12-27T18:42:00' },
  { id: 'DISC-1006', runId: BASE_RUN_ID, accountId: 'ACC112', internalReferenceId: 'REF012', type: 'MISSING_IN_BANK', internalAmount: 9200, internalDate: '2026-12-16', status: 'OPEN', createdDate: '2026-12-27T18:42:00' },
  { id: 'DISC-1005', runId: BASE_RUN_ID, accountId: 'ACC113', bankTransactionId: 'TXN013', internalReferenceId: 'REF013', type: 'DATE_MISMATCH', bankAmount: 6400, internalAmount: 6400, bankDate: '2026-12-09', internalDate: '2026-12-12', status: 'RESOLVED', createdDate: '2026-12-27T18:42:00', resolutionNote: 'Bank value date corrected after treasury confirmation.' },
  { id: 'DISC-1004', runId: BASE_RUN_ID, accountId: 'ACC115', bankTransactionId: 'TXN015', internalReferenceId: 'REF015', type: 'AMOUNT_MISMATCH', bankAmount: 3200, internalAmount: 3400, bankDate: '2026-12-17', internalDate: '2026-12-17', status: 'RESOLVED', createdDate: '2026-12-27T18:42:00', resolutionNote: 'Ledger entry overbooked by ₹200.00; correcting journal posted.' },
  { id: 'DISC-1003', runId: BASE_RUN_ID, accountId: 'ACC117', bankTransactionId: 'TXN017', internalReferenceId: 'REF017', type: 'DUPLICATE', bankAmount: 3980, internalAmount: 3980, bankDate: '2026-12-09', internalDate: '2026-12-09', status: 'RESOLVED', createdDate: '2026-12-27T18:42:00', resolutionNote: 'Duplicate bank import line removed; original entry retained.' },
  { id: 'DISC-1002', runId: BASE_RUN_ID, accountId: 'ACC119', bankTransactionId: 'TXN019', type: 'MISSING_IN_INTERNAL', bankAmount: 4150, bankDate: '2026-12-21', status: 'UNDER_REVIEW', createdDate: '2026-12-27T18:42:00', resolutionNote: 'Invoice match in progress with accounts payable.' },
]

export const mockDiscrepancies: Discrepancy[] = discrepancySeeds.map((seed) => ({
  ...seed,
  bankTransactionId: seed.bankTransactionId ?? null,
  internalReferenceId: seed.internalReferenceId ?? null,
  bankAmount: seed.bankAmount ?? null,
  internalAmount: seed.internalAmount ?? null,
  currency: 'INR',
  difference: (seed.bankAmount ?? 0) - (seed.internalAmount ?? 0),
}))

/** Current-month reconciliation outcome across all runs. */
export const reconciliationDistribution = [
  { key: 'matched', label: 'Matched', value: 22410, percent: 90.17, color: '#16845B' },
  { key: 'mismatched', label: 'Mismatched', value: 1293, percent: 5.2, color: '#B7791F' },
  { key: 'missing', label: 'Missing', value: 1150, percent: 4.63, color: '#C24141' },
]
