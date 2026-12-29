import type {
  DiscrepancyStatus,
  ReconciliationStatus,
  ReconciliationOptions,
  Transaction,
  TransactionSource,
} from '@/types'
import { getAccessToken } from '@/services/session'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080')
  .trim()
  .replace(/\/$/, '')

export class ApiError extends Error {
  readonly status: number

  constructor(
    message: string,
    status: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('FinTrack API is unavailable. Confirm the backend is running and try again.', 0)
  }
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null)
    const message =
      payload && typeof payload === 'object' && 'message' in payload && typeof payload.message === 'string'
        ? payload.message
        : `The request failed with status ${response.status}.`
    throw new ApiError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

function jsonBody(value: unknown) {
  return JSON.stringify(value)
}

export interface ApiUser {
  id: string
  name: string
  email: string
  role: string
  createdAt: string
}

export interface AuthPayload {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: ApiUser
}

export interface ApiJob {
  id: string
  jobName: string
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  totalTransactions: number | null
  matchedTransactions: number | null
  discrepancyCount: number | null
  createdAt: string
  startedAt: string | null
  completedAt: string | null
  errorMessage: string | null
}

export interface ApiUploadedFile {
  id: string
  originalFileName: string
  fileType: TransactionSource
  fileStatus: 'UPLOADED' | 'VALIDATING' | 'VALIDATED' | 'INVALID' | 'PROCESSING' | 'PROCESSED'
  fileSize: number
  uploadedAt: string
  jobId: string
  jobName: string
  validRecordCount: number | null
  importedRecordCount: number | null
}

export interface ApiTransaction {
  id: string
  transactionReference: string
  accountNumber: string
  source: TransactionSource
  amount: number
  currency: string
  transactionDate: string
  description: string | null
  status: string | null
  runId: string | null
}

export function toTransaction(item: ApiTransaction): Transaction {
  return {
    id: item.transactionReference,
    accountId: item.accountNumber,
    source: item.source,
    amount: item.amount,
    currency: item.currency,
    date: item.transactionDate,
    description: item.description ?? '',
    status: (item.status ?? 'PENDING') as ReconciliationStatus,
    runId: item.runId,
  }
}

export interface ApiTransactionPage {
  items: ApiTransaction[]
  total: number
}

export interface TransactionQuery {
  search?: string
  source?: TransactionSource
  status?: string
  from?: string
  to?: string
  sort?: string
  direction?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface ApiReconciliationResult {
  id: string
  jobId: string
  bankTransaction: ApiResultTransaction | null
  internalTransaction: ApiResultTransaction | null
  status: string
  differenceAmount: number
  remarks: string | null
  resolutionStatus: DiscrepancyStatus | null
  resolutionNote: string | null
  createdAt: string
}

export interface ApiResultTransaction {
  id: string
  transactionReference: string
  accountNumber: string
  amount: number
  currency: string
  transactionDate: string
  description: string | null
  transactionType: TransactionSource
}

export interface ApiDiscrepancy {
  id: string
  runId: string
  accountId: string
  bankTransactionId: string | null
  internalReferenceId: string | null
  type: string
  bankAmount: number | null
  internalAmount: number | null
  bankDate: string | null
  internalDate: string | null
  currency: string
  difference: number
  status: DiscrepancyStatus
  createdDate: string
  resolutionNote: string | null
}

export interface ApiSettings {
  general: {
    workspaceName: string
    defaultCurrency: string
    timeZone: string
  }
  reconciliation: ReconciliationOptions
  notifications: {
    processingCompleted: boolean
    reconciliationCompleted: boolean
    processingFailures: boolean
  }
  profile: ApiUser
}

export interface ApiDashboard {
  metrics: {
    totalTransactions: number
    matchedTransactions: number
    discrepancies: number
    totalJobs: number
    processingJobs: number
    totalTransactionsChange: number
    matchRate: number
    discrepancyRate: number
  }
  activity: Array<{ date: string; bank: number; internal: number }>
  resultCounts: Record<string, number>
  successTrend: Array<{ period: string; rate: number; volume: number }>
  recentRuns: Array<{
    id: string
    jobName: string
    bankFile: string | null
    internalFile: string | null
    status: ApiJob['status']
    totalTransactions: number
    matchedTransactions: number
    discrepancies: number
    createdAt: string
    durationSeconds: number | null
  }>
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<AuthPayload>('/api/auth/register', { method: 'POST', body: jsonBody(input) }),

  login: (input: { email: string; password: string }) =>
    request<AuthPayload>('/api/auth/login', { method: 'POST', body: jsonBody(input) }),

  getCurrentUser: () => request<ApiUser>('/api/auth/me'),

  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),

  updateProfile: (input: { name: string; email: string }) =>
    request<ApiUser>('/api/auth/me', { method: 'PATCH', body: jsonBody(input) }),

  getJobs: () => request<ApiJob[]>('/api/jobs'),

  createJob: (jobName: string) =>
    request<ApiJob>('/api/jobs', { method: 'POST', body: jsonBody({ jobName }) }),

  getFiles: () => request<ApiUploadedFile[]>('/api/files'),

  getFilesByJob: (jobId: string) =>
    request<ApiUploadedFile[]>(`/api/jobs/${encodeURIComponent(jobId)}/files`),

  uploadFile: (jobId: string, file: File, fileType: TransactionSource) => {
    const form = new FormData()
    form.append('file', file, file.name)
    form.append('fileType', fileType)
    return request<ApiUploadedFile>(`/api/jobs/${encodeURIComponent(jobId)}/files/upload`, {
      method: 'POST',
      body: form,
    })
  },

  validateFile: (fileId: string) =>
    request<{
      fileId: string
      status: ApiUploadedFile['fileStatus']
      validRecordCount: number
      importedRecordCount: number
      message: string
      errors: Array<{ rowNumber: number; column: string; message: string }>
    }>(`/api/files/${encodeURIComponent(fileId)}/validate`, { method: 'POST' }),

  getTransactions: (query: TransactionQuery = {}) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params.set(key, String(value))
    }
    if (query.limit === undefined) params.set('limit', '100')
    if (query.offset === undefined) params.set('offset', '0')
    return request<ApiTransactionPage>(`/api/transactions?${params.toString()}`)
  },

  getDiscrepancies: () => request<ApiDiscrepancy[]>('/api/discrepancies'),

  updateDiscrepancy: (id: string, patch: { status: DiscrepancyStatus; resolutionNote?: string }) =>
    request<ApiDiscrepancy>(`/api/discrepancies/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: jsonBody(patch),
    }),

  startReconciliation: (jobId: string, options: ReconciliationOptions) =>
    request<ApiJob>(`/api/reconciliation/${encodeURIComponent(jobId)}/start`, {
      method: 'POST',
      body: jsonBody(options),
    }),

  getResults: (jobId: string) =>
    request<ApiReconciliationResult[]>(
      `/api/reconciliation/${encodeURIComponent(jobId)}/results`,
    ),

  getSettings: () => request<ApiSettings>('/api/settings'),

  updateSettings: (settings: Omit<ApiSettings, 'profile'>) =>
    request<ApiSettings>('/api/settings', {
      method: 'PUT',
      body: jsonBody(settings),
    }),

  getDashboard: (days = 14) =>
    request<ApiDashboard>(`/api/dashboard?days=${encodeURIComponent(days)}`),
}
