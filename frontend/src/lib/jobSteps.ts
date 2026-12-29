import type { JobStatus, JobStep, JobType } from '@/types'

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
