export type TransactionSource = 'BANK' | 'INTERNAL'

export type ReconciliationStatus =
  | 'MATCHED'
  | 'AMOUNT_MISMATCH'
  | 'DATE_MISMATCH'
  | 'MISSING_IN_BANK'
  | 'MISSING_IN_INTERNAL'
  | 'REVIEW_REQUIRED'
  | 'DUPLICATE'
  | 'PENDING'

export interface Transaction {
  id: string
  accountId: string
  source: TransactionSource
  amount: number
  currency: string
  /** ISO date, yyyy-mm-dd */
  date: string
  description: string
  status: ReconciliationStatus
  runId: string | null
}

export type UploadStatus = 'READY' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

export interface UploadedFile {
  id: string
  fileName: string
  source: TransactionSource
  /** Size in bytes */
  size: number
  /** ISO datetime */
  uploadedAt: string
  status: UploadStatus
  recordsImported: number
  runId?: string | null
  jobId?: string
  jobName?: string
}

export type RunStatus = 'COMPLETED' | 'PROCESSING' | 'FAILED'

export interface ReconciliationRun {
  id: string
  bankFile: string
  internalFile: string
  totalRecords: number
  matched: number
  discrepancies: number
  status: RunStatus
  /** ISO datetime */
  date: string
  durationSeconds?: number | null
  note?: string
}

export type ReconciliationResultStatus = Exclude<ReconciliationStatus, 'PENDING'>

export interface ReconciliationResult {
  id: string
  runId: string
  accountId: string
  bankTransactionId: string | null
  internalReferenceId: string | null
  bankAmount: number | null
  internalAmount: number | null
  bankDate: string | null
  internalDate: string | null
  bankDescription?: string | null
  internalDescription?: string | null
  currency: string
  status: ReconciliationResultStatus
  /** bank amount − internal amount */
  difference: number
}

export type DiscrepancyType = Exclude<ReconciliationStatus, 'MATCHED' | 'PENDING'>
export type DiscrepancyStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED'

export interface Discrepancy {
  id: string
  runId: string
  accountId: string
  bankTransactionId: string | null
  internalReferenceId: string | null
  type: DiscrepancyType
  bankAmount: number | null
  internalAmount: number | null
  bankDate?: string | null
  internalDate?: string | null
  currency: string
  /** bank amount − internal amount */
  difference: number
  status: DiscrepancyStatus
  /** ISO datetime */
  createdDate: string
  resolutionNote?: string
}

export type JobStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
export type JobType = 'CSV Import' | 'Reconciliation' | 'Export' | 'Report Generation'

export interface JobStep {
  label: string
  status: 'done' | 'active' | 'pending' | 'failed'
  timestamp?: string
}

export interface ProcessingJob {
  id: string
  type: JobType
  sourceFile: string
  recordsProcessed: number
  totalRecords: number
  recordsFailed: number
  /** 0–100 */
  progress: number
  status: JobStatus
  startedAt: string
  completedAt?: string | null
  durationSeconds?: number | null
  errorDetails?: string
  steps: JobStep[]
  /** Seeded in-flight jobs advance slowly to keep the console feeling live. */
  autoProgress?: boolean
}

export type ReportStatus = 'COMPLETED' | 'PROCESSING' | 'FAILED'
export type ReportType =
  | 'Reconciliation Summary'
  | 'Discrepancy Report'
  | 'Monthly Report'
  | 'Diagnostic'

export interface Report {
  id: string
  name: string
  runId: string
  generatedAt: string
  totalRecords: number
  status: ReportStatus
  type: ReportType
}

export interface ActivityPoint {
  date: string
  bank: number
  internal: number
}

export interface MatchingCriteria {
  accountId: boolean
  amount: boolean
  currency: boolean
  date: boolean
}

export interface ReconciliationOptions {
  criteria: MatchingCriteria
  dateToleranceDays: number
  amountTolerance: number
}

export interface WorkspaceSettings {
  general: {
    workspaceName: string
    defaultCurrency: string
    timeZone: string
  }
  reconciliation: ReconciliationOptions
  profile: {
    name: string
    email: string
    role: string
  }
  notifications: {
    processingCompleted: boolean
    reconciliationCompleted: boolean
    processingFailures: boolean
  }
}

export interface DashboardNotification {
  id: string
  title: string
  detail: string
  time: string
  unread: boolean
  tone: 'info' | 'success' | 'warning' | 'danger'
}
