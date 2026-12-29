import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
  ReconciliationResultStatus,
  ReconciliationRun,
  Report,
  TransactionSource,
  UploadedFile,
  WorkspaceSettings,
} from '@/types'
import { buildJobSteps } from '@/lib/jobSteps'
import { summarizeResults, type ReconciliationSummary } from '@/lib/reconcile'
import { api, type ApiDashboard, type ApiJob, type ApiUploadedFile } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'

export interface StartReconciliationParams {
  jobId: string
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

type WorkspaceSettingsPatch = Partial<Omit<WorkspaceSettings, 'profile'>> & {
  profile?: Pick<WorkspaceSettings['profile'], 'name' | 'email'>
}

export interface DashboardMetrics {
  totalTransactions: number
  matchedTransactions: number
  discrepancies: number
  totalJobs: number
  processingJobs: number
  totalTransactionsChange: number
  matchRate: number
  discrepancyRate: number
}

const EMPTY_METRICS: DashboardMetrics = {
  totalTransactions: 0,
  matchedTransactions: 0,
  discrepancies: 0,
  totalJobs: 0,
  processingJobs: 0,
  totalTransactionsChange: 0,
  matchRate: 0,
  discrepancyRate: 0,
}

export const defaultSettings: WorkspaceSettings = {
  general: {
    workspaceName: 'FinTrack Operations',
    defaultCurrency: 'INR',
    timeZone: 'UTC',
  },
  reconciliation: {
    criteria: { accountId: true, amount: true, currency: true, date: true },
    dateToleranceDays: 2,
    amountTolerance: 0,
  },
  profile: {
    name: '',
    email: '',
    role: 'FINANCE_ANALYST',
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
  successTrend: ApiDashboard['successTrend']
  metrics: DashboardMetrics
  resultCounts: ApiDashboard['resultCounts']
  isLoading: boolean
  loadError: string | null
  refresh: () => Promise<void>
  loadResults: (jobId: string) => Promise<ReconciliationResult[]>
  createJob: (name: string) => Promise<ProcessingJob>
  stageFile: (file: File, source: TransactionSource, jobId: string) => Promise<UploadedFile>
  startReconciliation: (params: StartReconciliationParams) => Promise<StartReconciliationResult>
  updateDiscrepancy: (
    id: string,
    patch: { status: DiscrepancyStatus; resolutionNote?: string },
  ) => Promise<void>
  resolveResult: (result: ReconciliationResult, note?: string) => Promise<Discrepancy>
  updateSettings: (patch: WorkspaceSettingsPatch) => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

function fileStatus(status: ApiUploadedFile['fileStatus']): UploadedFile['status'] {
  switch (status) {
    case 'UPLOADED':
      return 'READY'
    case 'VALIDATING':
    case 'PROCESSING':
      return 'PROCESSING'
    case 'VALIDATED':
    case 'PROCESSED':
      return 'COMPLETED'
    case 'INVALID':
      return 'FAILED'
  }
}

function mapFile(file: ApiUploadedFile): UploadedFile {
  return {
    id: file.id,
    fileName: file.originalFileName,
    source: file.fileType,
    size: file.fileSize,
    uploadedAt: file.uploadedAt,
    status: fileStatus(file.fileStatus),
    recordsImported: file.importedRecordCount ?? 0,
    runId: null,
    jobId: file.jobId,
    jobName: file.jobName,
  }
}

function mapJob(job: ApiJob, files: UploadedFile[]): ProcessingJob {
  const jobFiles = files.filter((file) => file.jobId === job.id)
  const startedAt = job.startedAt ?? job.createdAt
  const totalRecords = job.totalTransactions ?? 0
  const completed = job.status === 'COMPLETED'
  const failed = job.status === 'FAILED'
  const progress = completed || failed ? 100 : 0
  return {
    id: job.id,
    type: 'Reconciliation',
    sourceFile: jobFiles.map((file) => file.fileName).join(', ') || job.jobName,
    recordsProcessed: completed ? totalRecords : 0,
    totalRecords,
    recordsFailed: failed ? totalRecords : 0,
    progress,
    status: job.status,
    startedAt,
    completedAt: job.completedAt,
    durationSeconds:
      job.startedAt && job.completedAt
        ? Math.max(0, Math.round((Date.parse(job.completedAt) - Date.parse(job.startedAt)) / 1000))
        : null,
    errorDetails: job.errorMessage ?? undefined,
    steps: buildJobSteps('Reconciliation', job.status, startedAt, { progress }),
  }
}

function mapRun(job: ApiJob, files: UploadedFile[]): ReconciliationRun | null {
  if (job.status === 'QUEUED') return null
  const jobFiles = files.filter((file) => file.jobId === job.id)
  const total = job.totalTransactions ?? 0
  const matched = job.matchedTransactions ?? 0
  return {
    id: job.id,
    bankFile: jobFiles.find((file) => file.source === 'BANK')?.fileName ?? 'Bank file',
    internalFile: jobFiles.find((file) => file.source === 'INTERNAL')?.fileName ?? 'Internal file',
    totalRecords: total,
    matched,
    discrepancies: job.discrepancyCount ?? 0,
    status:
      job.status === 'COMPLETED'
        ? 'COMPLETED'
        : job.status === 'FAILED'
          ? 'FAILED'
          : 'PROCESSING',
    date: job.completedAt ?? job.startedAt ?? job.createdAt,
    durationSeconds:
      job.startedAt && job.completedAt
        ? Math.max(0, Math.round((Date.parse(job.completedAt) - Date.parse(job.startedAt)) / 1000))
        : null,
  }
}

function mapResult(result: Awaited<ReturnType<typeof api.getResults>>[number]): ReconciliationResult {
  const bank = result.bankTransaction
  const internal = result.internalTransaction
  return {
    id: result.id,
    runId: result.jobId,
    accountId: bank?.accountNumber ?? internal?.accountNumber ?? '—',
    bankTransactionId: bank?.transactionReference ?? null,
    internalReferenceId: internal?.transactionReference ?? null,
    bankAmount: bank?.amount ?? null,
    internalAmount: internal?.amount ?? null,
    bankDate: bank?.transactionDate ?? null,
    internalDate: internal?.transactionDate ?? null,
    bankDescription: bank?.description,
    internalDescription: internal?.description,
    currency: bank?.currency ?? internal?.currency ?? 'INR',
    status: result.status as ReconciliationResultStatus,
    difference: result.differenceAmount,
  }
}

function mapDiscrepancy(
  discrepancy: Awaited<ReturnType<typeof api.getDiscrepancies>>[number],
): Discrepancy {
  return {
    ...discrepancy,
    type: discrepancy.type as DiscrepancyType,
    resolutionNote: discrepancy.resolutionNote ?? undefined,
  }
}

function mapDashboard(dashboard: ApiDashboard) {
  return {
    metrics: dashboard.metrics,
    resultCounts: dashboard.resultCounts,
    activity: dashboard.activity.map((point) => ({
      ...point,
      date: `${point.date}T00:00:00`,
    })),
  }
}

function reportsFromRuns(runs: ReconciliationRun[]): Report[] {
  return runs
    .filter((run) => run.status === 'COMPLETED')
    .map((run) => ({
      id: `report-${run.id}`,
      name: `Reconciliation summary - ${run.bankFile}`,
      runId: run.id,
      generatedAt: run.date,
      totalRecords: run.totalRecords,
      status: 'COMPLETED',
      type: 'Reconciliation Summary',
    }))
}

function mapSettings(
  settings: Awaited<ReturnType<typeof api.getSettings>>,
): WorkspaceSettings {
  return {
    general: settings.general,
    reconciliation: settings.reconciliation,
    notifications: settings.notifications,
    profile: {
      name: settings.profile.name,
      email: settings.profile.email,
      role: settings.profile.role,
    },
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, updateProfile } = useAuth()
  const [runs, setRuns] = useState<ReconciliationRun[]>([])
  const [resultsByRun, setResultsByRun] = useState<Record<string, ReconciliationResult[]>>({})
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([])
  const [jobs, setJobs] = useState<ProcessingJob[]>([])
  const [uploads, setUploads] = useState<UploadedFile[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [settings, setSettings] = useState<WorkspaceSettings>(defaultSettings)
  const [activity, setActivity] = useState<ActivityPoint[]>([])
  const [successTrend, setSuccessTrend] = useState<ApiDashboard['successTrend']>([])
  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS)
  const [resultCounts, setResultCounts] = useState<ApiDashboard['resultCounts']>({})
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!user) {
      setRuns([])
      setResultsByRun({})
      setDiscrepancies([])
      setJobs([])
      setUploads([])
      setReports([])
      setSettings(defaultSettings)
      setActivity([])
      setSuccessTrend([])
      setMetrics(EMPTY_METRICS)
      setResultCounts({})
      return
    }

    setIsLoading(true)
    setLoadError(null)
    try {
      const [apiJobs, apiFiles, apiDiscrepancies, apiSettings, apiDashboard] =
        await Promise.all([
          api.getJobs(),
          api.getFiles(),
          api.getDiscrepancies(),
          api.getSettings(),
          api.getDashboard(),
        ])
      const mappedFiles = apiFiles.map(mapFile)
      const mappedJobs = apiJobs.map((job) => mapJob(job, mappedFiles))
      const mappedRuns = apiJobs
        .map((job) => mapRun(job, mappedFiles))
        .filter((run): run is ReconciliationRun => run !== null)
      const dashboard = mapDashboard(apiDashboard)

      setUploads(mappedFiles)
      setJobs(mappedJobs)
      setRuns(mappedRuns)
      setDiscrepancies(apiDiscrepancies.map(mapDiscrepancy))
      setSettings(mapSettings(apiSettings))
      setActivity(dashboard.activity)
      setSuccessTrend(apiDashboard.successTrend)
      setMetrics(dashboard.metrics)
      setResultCounts(dashboard.resultCounts)
      setReports(reportsFromRuns(mappedRuns))
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Workspace data could not be loaded from the FinTrack API.',
      )
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [user])

  const loadResults = useCallback(async (jobId: string) => {
    const results = (await api.getResults(jobId)).map(mapResult)
    setResultsByRun((previous) => ({ ...previous, [jobId]: results }))
    return results
  }, [])

  useEffect(() => {
    void refresh().catch(() => undefined)
  }, [refresh])

  const createJob = useCallback(async (name: string) => {
    const created = await api.createJob(name)
    const mapped = mapJob(created, [])
    setJobs((previous) => [mapped, ...previous])
    return mapped
  }, [])

  const stageFile = useCallback(async (file: File, source: TransactionSource, jobId: string) => {
    const uploaded = mapFile(await api.uploadFile(jobId, file, source))
    setUploads((previous) => [uploaded, ...previous.filter((item) => item.id !== uploaded.id)])
    return uploaded
  }, [])

  const startReconciliation = useCallback(
    async ({
      jobId,
      bankUploadId,
      internalUploadId,
      options,
      onProgress,
    }: StartReconciliationParams) => {
      const jobFiles = (await api.getFilesByJob(jobId)).map(mapFile)
      const bankFile = jobFiles.find((file) => file.id === bankUploadId)
      const internalFile = jobFiles.find((file) => file.id === internalUploadId)
      if (!bankFile || !internalFile) {
        throw new Error('Select both uploaded files before starting reconciliation.')
      }
      if (
        bankFile.jobId !== jobId ||
        internalFile.jobId !== jobId ||
        bankFile.source !== 'BANK' ||
        internalFile.source !== 'INTERNAL'
      ) {
        throw new Error('Choose one BANK file and one INTERNAL file from the same queued job.')
      }

      onProgress?.(10, 'Validating uploaded files')
      for (const file of [bankFile, internalFile]) {
        if (file.status === 'READY') {
          const result = await api.validateFile(file.id)
          const nextFile: UploadedFile = {
            ...file,
            status: result.status === 'INVALID' ? 'FAILED' : 'COMPLETED',
            recordsImported: result.importedRecordCount,
          }
          setUploads((previous) => previous.map((item) => item.id === file.id ? nextFile : item))
          if (result.status === 'INVALID') {
            const details = result.errors
              .slice(0, 5)
              .map((item) => `Row ${item.rowNumber} (${item.column}): ${item.message}`)
              .join('\n')
            throw new Error(details || result.message || `${file.fileName} is not a valid CSV.`)
          }
        }
      }
      onProgress?.(35, 'Running reconciliation')
      const completedJob = await api.startReconciliation(jobId, options)
      if (completedJob.status !== 'COMPLETED') {
        throw new Error(
          completedJob.errorMessage ?? 'The reconciliation did not complete successfully.',
        )
      }
      onProgress?.(80, 'Loading persisted results')
      const results = (await api.getResults(jobId)).map(mapResult)
      const bankName = bankFile.fileName
      const internalName = internalFile.fileName
      const totalRecords = completedJob.totalTransactions ?? results.length
      const matched = completedJob.matchedTransactions ?? results.filter((item) => item.status === 'MATCHED').length
      const run: ReconciliationRun = {
        id: completedJob.id,
        bankFile: bankName,
        internalFile: internalName,
        totalRecords,
        matched,
        discrepancies: completedJob.discrepancyCount ?? totalRecords - matched,
        status: 'COMPLETED',
        date: completedJob.completedAt ?? completedJob.startedAt ?? completedJob.createdAt,
        durationSeconds:
          completedJob.startedAt && completedJob.completedAt
            ? Math.max(0, Math.round(
                (Date.parse(completedJob.completedAt) - Date.parse(completedJob.startedAt)) / 1000,
              ))
            : null,
      }
      setRuns((previous) => [run, ...previous.filter((item) => item.id !== run.id)])
      setResultsByRun((previous) => ({ ...previous, [run.id]: results }))
      setJobs((previous) => [
        mapJob(completedJob, [bankFile, internalFile]),
        ...previous.filter((item) => item.id !== completedJob.id),
      ])
      onProgress?.(100, 'Reconciliation complete')
      void refresh().catch(() => undefined)
      const summary = summarizeResults(results)
      return {
        run,
        results,
        summary: { comparisons: results.length, ...summary },
      }
    },
    [refresh],
  )

  const updateDiscrepancy = useCallback(
    async (
      id: string,
      patch: { status: DiscrepancyStatus; resolutionNote?: string },
    ) => {
      const updated = mapDiscrepancy(await api.updateDiscrepancy(id, patch))
      setDiscrepancies((previous) =>
        previous.map((item) => item.id === id ? updated : item),
      )
    },
    [],
  )

  const resolveResult = useCallback(
    async (result: ReconciliationResult, note?: string) => {
      const updated = mapDiscrepancy(await api.updateDiscrepancy(result.id, {
        status: 'RESOLVED',
        resolutionNote: note?.trim() || undefined,
      }))
      setDiscrepancies((previous) =>
        previous.map((item) => item.id === updated.id ? updated : item),
      )
      return updated
    },
    [],
  )

  const updateSettings = useCallback(
    async (patch: WorkspaceSettingsPatch) => {
      let currentSettings = settings
      if (patch.profile) {
        const profile = await updateProfile({
          name: patch.profile.name,
          email: patch.profile.email,
        })
        currentSettings = {
          ...currentSettings,
          profile: { ...profile },
        }
      }
      const nextSettings = {
        ...currentSettings,
        ...patch,
        profile: patch.profile
          ? { ...currentSettings.profile, ...patch.profile }
          : currentSettings.profile,
      }
      const persisted = await api.updateSettings({
        general: nextSettings.general,
        reconciliation: nextSettings.reconciliation,
        notifications: nextSettings.notifications,
      })
      setSettings(mapSettings(persisted))
    },
    [settings, updateProfile],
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
      activity,
      successTrend,
      metrics,
      resultCounts,
      isLoading,
      loadError,
      refresh,
      loadResults,
      createJob,
      stageFile,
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
      activity,
      successTrend,
      metrics,
      resultCounts,
      isLoading,
      loadError,
      refresh,
      loadResults,
      createJob,
      stageFile,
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
