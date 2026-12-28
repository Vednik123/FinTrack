import type { JobStatus, JobStep, JobType, ProcessingJob } from '@/types'

const STEP_LABELS: Record<JobType, string[]> = {
  'CSV Import': [
    'Queued for processing',
    'Parsing CSV file',
    'Validating records',
    'Writing records to ledger',
    'Import complete',
  ],
  Reconciliation: [
    'Queued for processing',
    'Loading source files',
    'Matching transactions',
    'Classifying discrepancies',
    'Generating results',
  ],
  Export: ['Queued for processing', 'Collecting reconciliation results', 'Writing CSV export', 'Export ready'],
  'Report Generation': ['Queued for processing', 'Aggregating run data', 'Building report', 'Report ready'],
}

function shiftSeconds(iso: string, seconds: number) {
  const date = new Date(iso)
  date.setSeconds(date.getSeconds() + seconds)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function buildJobSteps(
  type: JobType,
  status: JobStatus,
  startedAt: string,
  options: { progress?: number; durationSeconds?: number | null; failedAt?: number } = {},
): JobStep[] {
  const labels = STEP_LABELS[type]
  const { progress = 0, durationSeconds = 20, failedAt } = options
  const stepSeconds = Math.max(2, Math.round((durationSeconds ?? 20) / labels.length))

  return labels.map((label, index) => {
    if (status === 'COMPLETED') {
      return {
        label,
        status: 'done' as const,
        timestamp: index === 0 ? startedAt : shiftSeconds(startedAt, stepSeconds * index),
      }
    }
    if (status === 'FAILED') {
      const failingIndex = failedAt ?? Math.max(1, labels.length - 2)
      if (index < failingIndex) {
        return { label, status: 'done' as const, timestamp: shiftSeconds(startedAt, stepSeconds * index) }
      }
      if (index === failingIndex) {
        return { label, status: 'failed' as const, timestamp: shiftSeconds(startedAt, stepSeconds * index) }
      }
      return { label, status: 'pending' as const }
    }
    if (status === 'QUEUED') {
      return { label, status: 'pending' as const }
    }
    const activeIndex = Math.min(labels.length - 1, Math.floor((progress / 100) * labels.length))
    if (index < activeIndex) {
      return { label, status: 'done' as const, timestamp: shiftSeconds(startedAt, stepSeconds * index) }
    }
    if (index === activeIndex) {
      return { label, status: 'active' as const, timestamp: startedAt }
    }
    return { label, status: 'pending' as const }
  })
}

interface JobSeed {
  id: string
  type: JobType
  sourceFile: string
  recordsProcessed: number
  totalRecords: number
  recordsFailed: number
  progress: number
  status: JobStatus
  startedAt: string
  durationSeconds?: number | null
  errorDetails?: string
  failedAt?: number
  autoProgress?: boolean
}

const jobSeeds: JobSeed[] = [
  { id: 'JOB-3062', type: 'Report Generation', sourceFile: 'monthly_reconciliation_nov_2026.csv', recordsProcessed: 0, totalRecords: 5842, recordsFailed: 0, progress: 0, status: 'QUEUED', startedAt: '2026-12-28T08:12:00' },
  { id: 'JOB-3061', type: 'Reconciliation', sourceFile: 'kotak_statement_dec.csv', recordsProcessed: 1732, totalRecords: 3610, recordsFailed: 0, progress: 48, status: 'PROCESSING', startedAt: '2026-12-28T08:05:00', autoProgress: true },
  { id: 'JOB-3060', type: 'CSV Import', sourceFile: 'kotak_statement_dec.csv', recordsProcessed: 2461, totalRecords: 3610, recordsFailed: 0, progress: 68, status: 'PROCESSING', startedAt: '2026-12-28T08:02:00', autoProgress: true },
  { id: 'JOB-3059', type: 'CSV Import', sourceFile: 'internal_ledger_dec.csv', recordsProcessed: 1966, totalRecords: 4796, recordsFailed: 0, progress: 41, status: 'PROCESSING', startedAt: '2026-12-28T07:58:00', autoProgress: true },
  { id: 'JOB-3058', type: 'Export', sourceFile: 'reconciliation_export_dec.csv', recordsProcessed: 4812, totalRecords: 4812, recordsFailed: 0, progress: 100, status: 'COMPLETED', startedAt: '2026-12-28T07:52:00', durationSeconds: 18 },
  { id: 'JOB-3057', type: 'Reconciliation', sourceFile: 'hdfc_statement_dec.csv', recordsProcessed: 4812, totalRecords: 4812, recordsFailed: 0, progress: 100, status: 'COMPLETED', startedAt: '2026-12-27T18:41:00', durationSeconds: 42 },
  { id: 'JOB-3056', type: 'CSV Import', sourceFile: 'internal_ledger_dec.csv', recordsProcessed: 4796, totalRecords: 4796, recordsFailed: 2, progress: 100, status: 'COMPLETED', startedAt: '2026-12-27T18:39:00', durationSeconds: 31 },
  { id: 'JOB-3055', type: 'CSV Import', sourceFile: 'hdfc_statement_dec.csv', recordsProcessed: 4812, totalRecords: 4812, recordsFailed: 0, progress: 100, status: 'COMPLETED', startedAt: '2026-12-27T18:37:00', durationSeconds: 40 },
  { id: 'JOB-3054', type: 'CSV Import', sourceFile: 'icici_statement_dec.csv', recordsProcessed: 3946, totalRecords: 3946, recordsFailed: 0, progress: 100, status: 'COMPLETED', startedAt: '2026-12-24T10:12:00', durationSeconds: 34 },
  { id: 'JOB-3053', type: 'CSV Import', sourceFile: 'axis_statement_w51.csv', recordsProcessed: 1208, totalRecords: 5120, recordsFailed: 1208, progress: 100, status: 'FAILED', startedAt: '2026-12-23T16:07:00', durationSeconds: 51, failedAt: 2, errorDetails: 'Invalid amount "2,450.00 INR" at line 1209. Expected a plain decimal value.' },
  { id: 'JOB-3052', type: 'CSV Import', sourceFile: 'sbi_statement_dec.csv', recordsProcessed: 4204, totalRecords: 4204, recordsFailed: 0, progress: 100, status: 'COMPLETED', startedAt: '2026-12-21T09:25:00', durationSeconds: 29 },
  { id: 'JOB-3051', type: 'CSV Import', sourceFile: 'idfc_statement_nov.csv', recordsProcessed: 0, totalRecords: 2904, recordsFailed: 0, progress: 12, status: 'FAILED', startedAt: '2026-12-20T11:30:00', durationSeconds: 2, failedAt: 1, errorDetails: 'Required column "transaction_date" was not found in the header row.' },
]

export const mockJobs: ProcessingJob[] = jobSeeds.map((seed) => {
  const completedAt = seed.durationSeconds != null ? shiftSeconds(seed.startedAt, seed.durationSeconds) : null
  return {
    id: seed.id,
    type: seed.type,
    sourceFile: seed.sourceFile,
    recordsProcessed: seed.recordsProcessed,
    totalRecords: seed.totalRecords,
    recordsFailed: seed.recordsFailed,
    progress: seed.progress,
    status: seed.status,
    startedAt: seed.startedAt,
    completedAt,
    durationSeconds: seed.durationSeconds ?? null,
    errorDetails: seed.errorDetails,
    autoProgress: seed.autoProgress,
    steps: buildJobSteps(seed.type, seed.status, seed.startedAt, {
      progress: seed.progress,
      durationSeconds: seed.durationSeconds ?? null,
      failedAt: seed.failedAt,
    }),
  }
})
