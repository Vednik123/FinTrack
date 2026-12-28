import type {
  ActivityPoint,
  Discrepancy,
  ProcessingJob,
  ReconciliationResult,
  ReconciliationRun,
  Report,
  Transaction,
  UploadedFile,
} from '@/types'
import { activitySeries, mockTransactions } from '@/data/mockTransactions'
import {
  BASE_RUN_ID,
  mockDiscrepancies,
  mockReconciliationResults,
  mockRuns,
} from '@/data/mockReconciliation'
import { mockJobs } from '@/data/mockJobs'
import { mockReports } from '@/data/mockReports'
import { uploadHistorySeed } from '@/data/mockUploads'
import { sleep } from '@/lib/utils'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')

export const isBackendConfigured = apiBaseUrl.length > 0

async function getFromBackend<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}.`)
  }
  return (await response.json()) as T
}

function mockResponse<T>(factory: () => T, delayMs = 320): Promise<T> {
  return sleep(delayMs).then(factory)
}

/**
 * Single entry point for all data access. Components and hooks never call fetch directly.
 *
 * When `VITE_API_BASE_URL` points at the Java 21 + Quarkus service, reads are issued against
 * these endpoints:
 *   GET   /api/v1/transactions
 *   GET   /api/v1/reconciliation/runs
 *   GET   /api/v1/reconciliation/runs/{runId}/results
 *   GET   /api/v1/discrepancies
 *   GET   /api/v1/jobs
 *   GET   /api/v1/uploads
 *   GET   /api/v1/reports
 *   GET   /api/v1/dashboard/activity?days=
 *
 * Write operations that currently run against local state map to:
 *   POST   /api/v1/uploads                      (multipart/form-data)
 *   POST   /api/v1/reconciliation/runs          (bankUploadId, internalUploadId, criteria, tolerances)
 *   PATCH  /api/v1/discrepancies/{id}           (status, resolutionNote)
 */
export const api = {
  getTransactions: () =>
    isBackendConfigured ? getFromBackend<Transaction[]>('/api/v1/transactions') : mockResponse(() => mockTransactions),

  getRuns: () =>
    isBackendConfigured ? getFromBackend<ReconciliationRun[]>('/api/v1/reconciliation/runs') : mockResponse(() => mockRuns),

  getReconciliationResults: (runId: string) =>
    isBackendConfigured
      ? getFromBackend<ReconciliationResult[]>(`/api/v1/reconciliation/runs/${encodeURIComponent(runId)}/results`)
      : mockResponse(() => (runId === BASE_RUN_ID ? mockReconciliationResults : [])),

  getDiscrepancies: () =>
    isBackendConfigured ? getFromBackend<Discrepancy[]>('/api/v1/discrepancies') : mockResponse(() => mockDiscrepancies),

  getJobs: () =>
    isBackendConfigured ? getFromBackend<ProcessingJob[]>('/api/v1/jobs') : mockResponse(() => mockJobs),

  getUploadHistory: () =>
    isBackendConfigured ? getFromBackend<UploadedFile[]>('/api/v1/uploads') : mockResponse(() => uploadHistorySeed),

  getReports: () =>
    isBackendConfigured ? getFromBackend<Report[]>('/api/v1/reports') : mockResponse(() => mockReports),

  getActivity: (days: number) =>
    isBackendConfigured
      ? getFromBackend<ActivityPoint[]>(`/api/v1/dashboard/activity?days=${days}`)
      : mockResponse(() => activitySeries.slice(-days), 160),
}
