import type { Transaction, TransactionSource, UploadedFile } from '@/types'
import { toCsv } from '@/lib/csv'

export const uploadHistorySeed: UploadedFile[] = [
  { id: 'UP-4108', fileName: 'hdfc_statement_dec.csv', source: 'BANK', size: 421_888, uploadedAt: '2026-12-27T18:36:00', status: 'COMPLETED', recordsImported: 4812, runId: 'RUN-2041' },
  { id: 'UP-4107', fileName: 'internal_ledger_dec.csv', source: 'INTERNAL', size: 396_210, uploadedAt: '2026-12-27T18:38:00', status: 'COMPLETED', recordsImported: 4796, runId: 'RUN-2041' },
  { id: 'UP-4106', fileName: 'icici_statement_dec.csv', source: 'BANK', size: 338_412, uploadedAt: '2026-12-24T10:10:00', status: 'COMPLETED', recordsImported: 3946, runId: 'RUN-2040' },
  { id: 'UP-4105', fileName: 'netsuite_export_dec.csv', source: 'INTERNAL', size: 311_904, uploadedAt: '2026-12-24T10:11:00', status: 'COMPLETED', recordsImported: 3930, runId: 'RUN-2040' },
  { id: 'UP-4104', fileName: 'kotak_statement_dec.csv', source: 'BANK', size: 287_360, uploadedAt: '2026-12-28T08:02:00', status: 'PROCESSING', recordsImported: 2461, runId: null },
  { id: 'UP-4103', fileName: 'axis_statement_w51.csv', source: 'BANK', size: 448_512, uploadedAt: '2026-12-23T16:06:00', status: 'FAILED', recordsImported: 0, runId: null },
  { id: 'UP-4102', fileName: 'sbi_statement_dec.csv', source: 'BANK', size: 362_880, uploadedAt: '2026-12-21T09:23:00', status: 'COMPLETED', recordsImported: 4204, runId: 'RUN-2038' },
  { id: 'UP-4101', fileName: 'internal_ledger_w51.csv', source: 'INTERNAL', size: 341_708, uploadedAt: '2026-12-21T09:24:00', status: 'COMPLETED', recordsImported: 4190, runId: 'RUN-2038' },
]

export const MAX_FILE_SIZE = 10 * 1024 * 1024

export const SAMPLE_BANK_CSV = [
  'transaction_id,account_id,amount,currency,transaction_date,description',
  'TXN9001,ACC201,5000.00,INR,2026-12-20,NEFT CR-INV 8841',
  'TXN9002,ACC202,2000.00,INR,2026-12-20,UPI COLLECTION',
  'TXN9003,ACC203,3500.00,INR,2026-12-21,IMPS VENDOR PAYOUT',
  'TXN9004,ACC204,1000.00,INR,2026-12-21,CARD SETTLEMENT',
  'TXN9005,ACC206,2400.00,INR,2026-12-22,SALARY DISBURSEMENT',
  'TXN9006,ACC207,12400.00,INR,2026-12-22,RTGS VENDOR SETTLEMENT',
  'TXN9007,ACC208,7200.00,INR,2026-12-23,GST CHALLAN PAYMENT',
  'TXN9007,ACC208,7200.00,INR,2026-12-23,GST CHALLAN PAYMENT',
  'TXN9008,ACC209,7800.00,INR,2026-12-24,BANK CHARGES',
  '',
].join('\n')

export const SAMPLE_INTERNAL_CSV = [
  'reference_id,account_id,amount,currency,transaction_date,description',
  'REF9001,ACC201,5000.00,INR,2026-12-20,INV 8841 SETTLEMENT',
  'REF9002,ACC202,2500.00,INR,2026-12-20,UPI COLLECTION BATCH',
  'REF9004,ACC204,1000.00,INR,2026-12-21,CARD SETTLEMENT BATCH',
  'REF9005,ACC206,2400.00,INR,2026-12-25,SALARY DISBURSEMENT DEC',
  'REF9006,ACC207,12400.00,INR,2026-12-22,RTGS VENDOR SETTLEMENT',
  'REF9007,ACC208,7200.00,INR,2026-12-23,GST CHALLAN PAYMENT',
  'REF9009,ACC210,3500.00,INR,2026-12-24,INTEREST CREDIT',
  'REF9010,ACC211,8900.00,INR,2026-12-26,FD INTEREST CREDIT',
  '',
].join('\n')

/** Serialises the mock ledger to CSV so seeded uploads can be re-run through the engine. */
export function buildTransactionsCsv(transactions: Transaction[], source: TransactionSource) {
  const rows = transactions.filter((transaction) => transaction.source === source && transaction.status !== 'PENDING')
  const idHeader = source === 'BANK' ? 'transaction_id' : 'reference_id'

  return toCsv(rows, [
    { header: idHeader, value: (row) => row.id },
    { header: 'account_id', value: (row) => row.accountId },
    { header: 'amount', value: (row) => row.amount.toFixed(2) },
    { header: 'currency', value: (row) => row.currency },
    { header: 'transaction_date', value: (row) => row.date },
    { header: 'description', value: (row) => row.description },
  ])
}
