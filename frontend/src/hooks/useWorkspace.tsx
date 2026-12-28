import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  ActivityPoint,
  Discrepancy,
  DiscrepancyStatus,
  DiscrepancyType,
  ProcessingJob,
  ReconciliationOptions,
  ReconciliationResult,
  ReconciliationRun,
  Report,
  TransactionSource,
  UploadedFile,
  WorkspaceSettings,
} from '@/types'
import { activitySeries, mockTransactions } from '@/data/mockTransactions'
import {
  BASE_RUN_ID,
  mockDiscrepancies,
  mockReconciliationResults,
  mockRuns,
} from '@/data/mockReconciliation'
import { buildJobSteps, mockJobs } from '@/data/mockJobs'
import { mockReports } from '@/data/mockReports'
import { buildTransactionsCsv, uploadHistorySeed } from '@/data/mockUploads'
import { parseCsv } from '@/lib/csv'
import {
  BANK_COLUMNS,
  INTERNAL_COLUMNS,
  findMissingColumns,
  parseRecords,
  reconcile,
  type ReconciliationSummary,
} from '@/lib/reconcile'
import { sleep } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'

export interface StagedFileInput {
  name: string
  size: number
  content: string
}

export interface StartReconciliationParams {
  bankUploadId: string
  internalUploadId: string
  options: ReconciliationOptions
  onProgress?: (percent: number, stage: string) => void
}

export interface StartReconciliationResult {
  run: ReconciliationRun
  results: ReconciliationResult[]
  summary: ReconciliationSummary
}

export const defaultSettings: WorkspaceSettings = {
  general: {
    workspaceName: 'FinTrack Operations',
    defaultCurrency: 'INR',
    timeZone: 'Asia/Kolkata (GMT+05:30)',
  },
  reconciliation: {
    criteria: { accountId: true, amount: true, currency: true, date: true },
    dateToleranceDays: 2,
    amountTolerance: 0,
  },
  profile: {
    name: 'Vedant Nikam',
    email: 'vedant.nikam@fintrack.io',
    role: 'Administrator',
  },
  notifications: {
    processingCompleted: true,
    reconciliationCompleted: true,
    processingFailures: true,
  },
}

interface WorkspaceContextValue {
  runs: ReconciliationRun[]
  resultsByRun: Record<string, ReconciliationResult[]>
  discrepancies: Discrepancy[]
  jobs: ProcessingJob[]
  uploads: UploadedFile[]
  reports: Report[]
  settings: WorkspaceSettings
  activity: ActivityPoint[]
  stageFile: (file: StagedFileInput, source: TransactionSource) => UploadedFile
  removeFile: (uploadId: string) => void
  startReconciliation: (params: StartReconciliationParams) => Promise<StartReconciliationResult>
  updateDiscrepancy: (id: string, patch: { status?: DiscrepancyStatus; resolutionNote?: string }) => void
  resolveResult: (result: ReconciliationResult, note?: string) => Discrepancy
  updateSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

function localIso(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function seedFileContents() {
  const map = new Map<string, string>()
  const bankCsv = buildTransactionsCsv(mockTransactions, 'BANK')
  const internalCsv = buildTransactionsCsv(mockTransactions, 'INTERNAL')
  for (const upload of uploadHistorySeed) {
    if (upload.status === 'COMPLETED') {
      map.set(upload.id, upload.source === 'BANK' ? bankCsv : internalCsv)
    }
  }
  return map
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, updateProfile } = useAuth()
  const [runs, setRuns] = useState<ReconciliationRun[]>(mockRuns)
  const [resultsByRun, setResultsByRun] = useState<Record<string, ReconciliationResult[]>>({
    [BASE_RUN_ID]: mockReconciliationResults,
  })
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>(mockDiscrepancies)
  const [jobs, setJobs] = useState<ProcessingJob[]>(mockJobs)
  const [uploads, setUploads] = useState<UploadedFile[]>(uploadHistorySeed)
  const [reports] = useState<Report[]>(mockReports)
  const [settings, setSettings] = useState<WorkspaceSettings>(() => ({
    ...defaultSettings,
    profile: {
      name: user?.name ?? defaultSettings.profile.name,
      email: user?.email ?? defaultSettings.profile.email,
      role: user?.role ?? defaultSettings.profile.role,
    },
  }))

  const fileContentsRef = useRef<Map<string, string> | null>(null)
  if (fileContentsRef.current === null) {
    fileContentsRef.current = seedFileContents()
  }

  const uploadCounterRef = useRef(4108)
  const runCounterRef = useRef(2041)
  const jobCounterRef = useRef(3062)
  const discrepancyCounterRef = useRef(1016)

  // Seeded in-flight jobs advance slowly so the jobs console reads as live without ever finishing.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setJobs((previous) =>
        previous.map((job) => {
          if (job.status !== 'PROCESSING' || !job.autoProgress || job.progress >= 92) return job
          const progress = Math.min(92, job.progress + 1)
          return {
            ...job,
            progress,
            recordsProcessed: Math.min(job.totalRecords, Math.round((job.totalRecords * progress) / 100)),
          }
        }),
      )
    }, 6000)
    return () => window.clearInterval(interval)
  }, [])

  const stageFile = useCallback((file: StagedFileInput, source: TransactionSource) => {
    const upload: UploadedFile = {
      id: `UP-${++uploadCounterRef.current}`,
      fileName: file.name,
      source,
      size: file.size,
      uploadedAt: localIso(),
      status: 'READY',
      recordsImported: 0,
      runId: null,
    }
    fileContentsRef.current?.set(upload.id, file.content)
    setUploads((previous) => [upload, ...previous])
    return upload
  }, [])

  const removeFile = useCallback((uploadId: string) => {
    fileContentsRef.current?.delete(uploadId)
    setUploads((previous) => previous.filter((upload) => upload.id !== uploadId))
  }, [])

  const startReconciliation = useCallback(
    async ({ bankUploadId, internalUploadId, options, onProgress }: StartReconciliationParams) => {
      const bankUpload = uploads.find((upload) => upload.id === bankUploadId)
      const internalUpload = uploads.find((upload) => upload.id === internalUploadId)

      if (!bankUpload || !internalUpload) {
        throw new Error('Select both a bank statement and an internal ledger to continue.')
      }
      if (bankUpload.source !== 'BANK') {
        throw new Error(`${bankUpload.fileName} is not a bank statement. Choose a bank CSV for the bank source.`)
      }
      if (internalUpload.source !== 'INTERNAL') {
        throw new Error(`${internalUpload.fileName} is not an internal ledger. Choose an internal CSV for the internal source.`)
      }

      const bankContent = fileContentsRef.current?.get(bankUploadId)
      const internalContent = fileContentsRef.current?.get(internalUploadId)
      if (!bankContent || !internalContent) {
        throw new Error('The selected files are no longer available. Upload them again to continue.')
      }

      const bankCsv = parseCsv(bankContent)
      const internalCsv = parseCsv(internalContent)

      const missingBank = findMissingColumns(bankCsv.headers, BANK_COLUMNS)
      if (missingBank.length > 0) {
        throw new Error(`${bankUpload.fileName} is missing required column${missingBank.length > 1 ? 's' : ''}: ${missingBank.join(', ')}.`)
      }
      const missingInternal = findMissingColumns(internalCsv.headers, INTERNAL_COLUMNS)
      if (missingInternal.length > 0) {
        throw new Error(`${internalUpload.fileName} is missing required column${missingInternal.length > 1 ? 's' : ''}: ${missingInternal.join(', ')}.`)
      }

      const bankRecords = parseRecords(bankCsv.rows, 'transaction_id')
      const internalRecords = parseRecords(internalCsv.rows, 'reference_id')

      if (bankRecords.records.length === 0) {
        throw new Error(`No valid records were found in ${bankUpload.fileName}. Check the amount and transaction_date columns.`)
      }
      if (internalRecords.records.length === 0) {
        throw new Error(`No valid records were found in ${internalUpload.fileName}. Check the amount and transaction_date columns.`)
      }

      const runId = `RUN-${++runCounterRef.current}`
      const jobId = `JOB-${++jobCounterRef.current}`
      const startedAt = new Date()
      const startedIso = localIso(startedAt)
      const jobTotal = bankRecords.records.length + internalRecords.records.length
      const { results, summary } = reconcile(bankRecords.records, internalRecords.records, options, runId)

      const pendingRun: ReconciliationRun = {
        id: runId,
        bankFile: bankUpload.fileName,
        internalFile: internalUpload.fileName,
        totalRecords: results.length,
        matched: 0,
        discrepancies: 0,
        status: 'PROCESSING',
        date: startedIso,
        durationSeconds: null,
        note: 'Matching transactions against internal ledger.',
      }

      const pendingJob: ProcessingJob = {
        id: jobId,
        type: 'Reconciliation',
        sourceFile: bankUpload.fileName,
        recordsProcessed: 0,
        totalRecords: jobTotal,
        recordsFailed: 0,
        progress: 4,
        status: 'PROCESSING',
        startedAt: startedIso,
        completedAt: null,
        durationSeconds: null,
        steps: buildJobSteps('Reconciliation', 'PROCESSING', startedIso, { progress: 4 }),
      }

      setRuns((previous) => [pendingRun, ...previous])
      setJobs((previous) => [pendingJob, ...previous])
      setUploads((previous) =>
        previous.map((upload) =>
          upload.id === bankUploadId || upload.id === internalUploadId
            ? { ...upload, status: 'PROCESSING' as const, runId }
            : upload,
        ),
      )

      const stages = [
        { percent: 24, stage: 'Parsing CSV files' },
        { percent: 52, stage: 'Validating records' },
        { percent: 79, stage: 'Matching transactions' },
        { percent: 100, stage: 'Finalising results' },
      ]

      for (const stage of stages) {
        await sleep(480)
        onProgress?.(stage.percent, stage.stage)
        if (stage.percent < 100) {
          setJobs((previous) =>
            previous.map((job) =>
              job.id === jobId
                ? {
                    ...job,
                    progress: stage.percent,
                    recordsProcessed: Math.round((jobTotal * stage.percent) / 100),
                    steps: buildJobSteps('Reconciliation', 'PROCESSING', startedIso, { progress: stage.percent }),
                  }
                : job,
            ),
          )
        }
      }

      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt.getTime()) / 1000))
      const completedIso = localIso()

      const completedRun: ReconciliationRun = {
        ...pendingRun,
        matched: summary.matched,
        discrepancies: results.length - summary.matched,
        status: 'COMPLETED',
        durationSeconds,
        note: undefined,
      }

      setRuns((previous) => previous.map((run) => (run.id === runId ? completedRun : run)))
      setResultsByRun((previous) => ({ ...previous, [runId]: results }))
      setJobs((previous) =>
        previous.map((job) =>
          job.id === jobId
            ? {
                ...job,
                progress: 100,
                status: 'COMPLETED',
                recordsProcessed: jobTotal,
                recordsFailed: bankRecords.skipped + internalRecords.skipped,
                completedAt: completedIso,
                durationSeconds,
                steps: buildJobSteps('Reconciliation', 'COMPLETED', startedIso, { durationSeconds }),
              }
            : job,
        ),
      )
      setUploads((previous) =>
        previous.map((upload) => {
          if (upload.id === bankUploadId) {
            return { ...upload, status: 'COMPLETED' as const, runId, recordsImported: bankRecords.records.length }
          }
          if (upload.id === internalUploadId) {
            return { ...upload, status: 'COMPLETED' as const, runId, recordsImported: internalRecords.records.length }
          }
          return upload
        }),
      )

      const newDiscrepancies: Discrepancy[] = results
        .filter((result) => result.status !== 'MATCHED')
        .map((result) => ({
          id: `DISC-${++discrepancyCounterRef.current}`,
          runId,
          accountId: result.accountId,
          bankTransactionId: result.bankTransactionId,
          internalReferenceId: result.internalReferenceId,
          type: result.status as DiscrepancyType,
          bankAmount: result.bankAmount,
          internalAmount: result.internalAmount,
          bankDate: result.bankDate,
          internalDate: result.internalDate,
          currency: result.currency,
          difference: result.difference,
          status: 'OPEN' as const,
          createdDate: completedIso,
        }))

      if (newDiscrepancies.length > 0) {
        setDiscrepancies((previous) => [...newDiscrepancies, ...previous])
      }

      return { run: completedRun, results, summary }
    },
    [uploads],
  )

  const updateDiscrepancy = useCallback(
    (id: string, patch: { status?: DiscrepancyStatus; resolutionNote?: string }) => {
      setDiscrepancies((previous) =>
        previous.map((discrepancy) => (discrepancy.id === id ? { ...discrepancy, ...patch } : discrepancy)),
      )
    },
    [],
  )

  const resolveResult = useCallback(
    (result: ReconciliationResult, note?: string) => {
      const trimmedNote = note?.trim()
      const existing = discrepancies.find(
        (discrepancy) =>
          discrepancy.runId === result.runId &&
          discrepancy.accountId === result.accountId &&
          discrepancy.bankTransactionId === result.bankTransactionId &&
          discrepancy.internalReferenceId === result.internalReferenceId,
      )

      if (existing) {
        const updated: Discrepancy = {
          ...existing,
          status: 'RESOLVED',
          resolutionNote:
            trimmedNote || existing.resolutionNote || 'Marked as resolved during reconciliation review.',
        }
        setDiscrepancies((previous) =>
          previous.map((discrepancy) => (discrepancy.id === existing.id ? updated : discrepancy)),
        )
        return updated
      }

      const created: Discrepancy = {
        id: `DISC-${++discrepancyCounterRef.current}`,
        runId: result.runId,
        accountId: result.accountId,
        bankTransactionId: result.bankTransactionId,
        internalReferenceId: result.internalReferenceId,
        type: result.status as DiscrepancyType,
        bankAmount: result.bankAmount,
        internalAmount: result.internalAmount,
        bankDate: result.bankDate,
        internalDate: result.internalDate,
        currency: result.currency,
        difference: result.difference,
        status: 'RESOLVED',
        createdDate: localIso(),
        resolutionNote: trimmedNote || 'Marked as resolved during reconciliation review.',
      }
      setDiscrepancies((previous) => [created, ...previous])
      return created
    },
    [discrepancies],
  )

  const updateSettings = useCallback(
    async (patch: Partial<WorkspaceSettings>) => {
      if (patch.profile) {
        await updateProfile(patch.profile)
      }
      setSettings((previous) => ({ ...previous, ...patch }))
    },
    [updateProfile],
  )

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      runs,
      resultsByRun,
      discrepancies,
      jobs,
      uploads,
      reports,
      settings,
      activity: activitySeries,
      stageFile,
      removeFile,
      startReconciliation,
      updateDiscrepancy,
      resolveResult,
      updateSettings,
    }),
    [
      runs,
      resultsByRun,
      discrepancies,
      jobs,
      uploads,
      reports,
      settings,
      stageFile,
      removeFile,
      startReconciliation,
      updateDiscrepancy,
      resolveResult,
      updateSettings,
    ],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error('useWorkspace must be used inside a WorkspaceProvider.')
  }
  return context
}
