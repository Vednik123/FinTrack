import type { Report } from '@/types'
import { mockRuns } from './mockReconciliation'

export const mockReports: Report[] = [
  { id: 'RPT-3007', name: 'Monthly Reconciliation — November 2026', runId: 'RUN-2036', generatedAt: '2026-12-28T08:12:00', totalRecords: 5842, status: 'PROCESSING', type: 'Monthly Report' },
  { id: 'RPT-3006', name: 'Reconciliation Summary — RUN-2041', runId: 'RUN-2041', generatedAt: '2026-12-27T18:44:00', totalRecords: 4812, status: 'COMPLETED', type: 'Reconciliation Summary' },
  { id: 'RPT-3005', name: 'Discrepancy Report — RUN-2041', runId: 'RUN-2041', generatedAt: '2026-12-27T18:45:00', totalRecords: 424, status: 'COMPLETED', type: 'Discrepancy Report' },
  { id: 'RPT-3004', name: 'Discrepancy Report — RUN-2040', runId: 'RUN-2040', generatedAt: '2026-12-24T10:18:00', totalRecords: 334, status: 'COMPLETED', type: 'Discrepancy Report' },
  { id: 'RPT-3003', name: 'Failed Run Diagnostic — RUN-2039', runId: 'RUN-2039', generatedAt: '2026-12-23T16:12:00', totalRecords: 0, status: 'COMPLETED', type: 'Diagnostic' },
  { id: 'RPT-3002', name: 'Reconciliation Summary — RUN-2038', runId: 'RUN-2038', generatedAt: '2026-12-21T09:31:00', totalRecords: 4204, status: 'COMPLETED', type: 'Reconciliation Summary' },
  { id: 'RPT-3001', name: 'Monthly Reconciliation — October 2026', runId: 'RUN-2033', generatedAt: '2026-11-01T12:05:00', totalRecords: 4392, status: 'COMPLETED', type: 'Monthly Report' },
]

const completedRuns = mockRuns.filter((run) => run.status === 'COMPLETED')

export const reportTotals = {
  totalRuns: mockRuns.length,
  completedRuns: completedRuns.length,
  transactionsProcessed: completedRuns.reduce((sum, run) => sum + run.totalRecords, 0),
  matchedTransactions: completedRuns.reduce((sum, run) => sum + run.matched, 0),
  unmatchedTransactions: completedRuns.reduce((sum, run) => sum + run.discrepancies, 0),
}

export const matchedVsUnmatched = [
  {
    key: 'matched',
    label: 'Matched',
    value: reportTotals.matchedTransactions,
    percent: Number(((reportTotals.matchedTransactions / reportTotals.transactionsProcessed) * 100).toFixed(1)),
    color: '#315EAB',
  },
  {
    key: 'unmatched',
    label: 'Unmatched',
    value: reportTotals.unmatchedTransactions,
    percent: Number(((reportTotals.unmatchedTransactions / reportTotals.transactionsProcessed) * 100).toFixed(1)),
    color: '#D5DCE7',
  },
]

export const successTrend = [
  { period: 'Apr', rate: 86.4, volume: 28400 },
  { period: 'May', rate: 87.1, volume: 30120 },
  { period: 'Jun', rate: 87.9, volume: 31540 },
  { period: 'Jul', rate: 88.6, volume: 29880 },
  { period: 'Aug', rate: 88.1, volume: 31260 },
  { period: 'Sep', rate: 89.4, volume: 32940 },
  { period: 'Oct', rate: 89.9, volume: 34180 },
  { period: 'Nov', rate: 90.3, volume: 35220 },
  { period: 'Dec', rate: 90.8, volume: 32974 },
]

export const discrepancyBreakdown = [
  { category: 'Amount mismatch', count: 842, color: '#B7791F' },
  { category: 'Missing in internal', count: 486, color: '#C24141' },
  { category: 'Missing in bank', count: 344, color: '#9A4B4B' },
  { category: 'Date mismatch', count: 122, color: '#315EAB' },
  { category: 'Duplicate', count: 48, color: '#9AA7B8' },
]
