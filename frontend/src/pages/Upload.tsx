import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/shared/PageHeader'
import { CsvRequirements } from '@/components/upload/CsvRequirements'
import { FileDropzone } from '@/components/upload/FileDropzone'
import { ProcessingProgress } from '@/components/upload/ProcessingProgress'
import { UploadHistory } from '@/components/upload/UploadHistory'
import type { SelectedUploadFile } from '@/components/upload/types'
import { MAX_FILE_SIZE } from '@/lib/uploadSamples'
import { useWorkspace } from '@/hooks/useWorkspace'
import { parseCsv } from '@/lib/csv'
import { BANK_COLUMNS, INTERNAL_COLUMNS, findMissingColumns, parseRecords } from '@/lib/reconcile'
import type { TransactionSource } from '@/types'
import { formatFileSize, formatNumber } from '@/lib/utils'

const EMPTY_FILE: Omit<SelectedUploadFile, 'fileName' | 'size' | 'error'> = {
  uploadId: null,
  file: null,
  recordCount: 0,
  skipped: 0,
}

export default function Upload() {
  const navigate = useNavigate()
  const { createJob, stageFile, startReconciliation, settings } = useWorkspace()
  const [bankFile, setBankFile] = useState<SelectedUploadFile | null>(null)
  const [internalFile, setInternalFile] = useState<SelectedUploadFile | null>(null)
  const [jobName, setJobName] = useState(
    () => `Reconciliation - ${new Date().toISOString().slice(0, 10)}`,
  )
  const [processing, setProcessing] = useState({ open: false, percent: 0 })
  const activeJobId = useRef<string | null>(null)

  const setFileForSource = (source: TransactionSource, file: SelectedUploadFile | null) => {
    if (source === 'BANK') setBankFile(file)
    else setInternalFile(file)
  }

  const handleSelectFile = async (file: File, source: TransactionSource) => {
    const previous = source === 'BANK' ? bankFile : internalFile
    if (previous?.uploadId) {
      toast.warning('This file is already uploaded', {
        description: 'Start a new upload workflow to replace a persisted file.',
      })
      return
    }
    const reject = (error: string) => {
      setFileForSource(source, { ...EMPTY_FILE, fileName: file.name, size: file.size, error })
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      reject('Only .csv files are accepted. Export the statement as CSV and try again.')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      reject(`This file is ${formatFileSize(file.size)}. The maximum allowed size is ${formatFileSize(MAX_FILE_SIZE)}.`)
      return
    }
    if (file.size === 0) {
      reject('The file is empty. Choose a CSV with a header row and at least one transaction.')
      return
    }

    let content: string
    try {
      content = await file.text()
    } catch {
      reject('The file could not be read. Try selecting it again.')
      return
    }

    const parsed = parseCsv(content)
    const requiredColumns = source === 'BANK' ? BANK_COLUMNS : INTERNAL_COLUMNS
    const missing = findMissingColumns(parsed.headers, requiredColumns)
    if (missing.length > 0) {
      reject(`Missing required column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`)
      return
    }

    const { records, skipped } = parseRecords(parsed.rows, 'transactionReference')
    if (records.length === 0) {
      reject('No valid records were found. Check that amount is numeric and transactionDate is a valid date.')
      return
    }

    setFileForSource(source, {
      fileName: file.name,
      size: file.size,
      file,
      uploadId: null,
      recordCount: records.length,
      skipped,
      error: null,
    })
  }

  const handleRemoveFile = (source: TransactionSource) => {
    const current = source === 'BANK' ? bankFile : internalFile
    if (current?.uploadId) {
      setBankFile(null)
      setInternalFile(null)
      activeJobId.current = null
      toast.info('Uploaded files are retained', {
        description: 'The backend keeps persisted uploads. Select a fresh pair to create another job.',
      })
      return
    }
    setFileForSource(source, null)
  }

  const bankReady = Boolean(bankFile?.file)
  const internalReady = Boolean(internalFile?.file)
  const canStart = bankReady && internalReady && !processing.open
  const totalRecords = (bankFile?.recordCount ?? 0) + (internalFile?.recordCount ?? 0)

  const handleStart = async () => {
    if (!bankFile?.file || !internalFile?.file || !jobName.trim()) return
    setProcessing({ open: true, percent: 0 })
    try {
      const job = activeJobId.current
        ? { id: activeJobId.current }
        : await createJob(jobName.trim())
      activeJobId.current = job.id

      const bankUpload = bankFile.uploadId
        ? { id: bankFile.uploadId }
        : await stageFile(bankFile.file, 'BANK', job.id)
      setBankFile((previous) => previous ? { ...previous, uploadId: bankUpload.id } : previous)

      const internalUpload = internalFile.uploadId
        ? { id: internalFile.uploadId }
        : await stageFile(internalFile.file, 'INTERNAL', job.id)
      setInternalFile((previous) =>
        previous ? { ...previous, uploadId: internalUpload.id } : previous,
      )

      const result = await startReconciliation({
        jobId: job.id,
        bankUploadId: bankUpload.id,
        internalUploadId: internalUpload.id,
        options: settings.reconciliation,
        onProgress: (percent) => setProcessing({ open: true, percent }),
      })
      toast.success('Reconciliation complete', {
        description: `${result.run.id} · ${formatNumber(result.summary.matched)} matched of ${formatNumber(result.results.length)} comparisons.`,
      })
      activeJobId.current = null
      setBankFile(null)
      setInternalFile(null)
      navigate(`/reconciliation?run=${result.run.id}`)
    } catch (error) {
      setProcessing({ open: false, percent: 0 })
      toast.error('Reconciliation could not start', {
        description: error instanceof Error ? error.message : 'The backend could not process these files.',
      })
    }
  }

  return (
    <>
      <PageHeader
        title="Upload Transactions"
        description="Upload bank and internal transaction CSV files for a reconciliation job."
      />

      <div className="max-w-xl">
        <Label htmlFor="upload-job-name" className="mb-1.5">
          Reconciliation job name
        </Label>
        <Input
          id="upload-job-name"
          value={jobName}
          onChange={(event) => setJobName(event.target.value)}
          maxLength={60}
          disabled={processing.open}
        />
      </div>

      <section aria-label="File uploads" className="grid gap-5 lg:grid-cols-2">
        <FileDropzone
          source="BANK"
          file={bankFile}
          onSelectFile={(file) => handleSelectFile(file, 'BANK')}
          onRemove={() => handleRemoveFile('BANK')}
          disabled={processing.open}
        />
        <FileDropzone
          source="INTERNAL"
          file={internalFile}
          onSelectFile={(file) => handleSelectFile(file, 'INTERNAL')}
          onRemove={() => handleRemoveFile('INTERNAL')}
          disabled={processing.open}
        />
      </section>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex min-w-0 flex-1 basis-[320px] items-start gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0 text-[12.5px] leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">
                {canStart
                  ? 'Both files are ready to upload and validate'
                  : 'Select a bank statement and an internal ledger to continue'}
              </p>
              <p>
                {bankReady && internalReady
                  ? `${formatNumber(totalRecords)} candidate records · date tolerance ±${settings.reconciliation.dateToleranceDays} days.`
                  : 'Files are sent to the FinTrack backend when you start the job.'}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="lg"
            onClick={handleStart}
            disabled={!canStart || !jobName.trim()}
          >
            <Play className="size-3.5" aria-hidden="true" />
            Start Reconciliation
          </Button>
        </div>
      </Card>

      <CsvRequirements />
      <UploadHistory />
      <ProcessingProgress
        open={processing.open}
        percent={processing.percent}
        bankFile={bankFile?.fileName ?? ''}
        internalFile={internalFile?.fileName ?? ''}
      />
    </>
  )
}
