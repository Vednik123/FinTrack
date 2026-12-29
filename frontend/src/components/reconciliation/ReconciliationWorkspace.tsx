import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProcessingProgress } from '@/components/upload/ProcessingProgress'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { MatchingCriteria, UploadedFile } from '@/types'
import { clamp, formatNumber } from '@/lib/utils'

const CRITERIA_OPTIONS: Array<{ key: keyof MatchingCriteria; label: string }> = [
  { key: 'accountId', label: 'Account ID' },
  { key: 'amount', label: 'Amount' },
  { key: 'currency', label: 'Currency' },
  { key: 'date', label: 'Transaction Date' },
]

function pickDefault(files: UploadedFile[]) {
  // Ready files are freshly staged; otherwise use the most recent upload (uploads are stored newest first).
  return files.find((file) => file.status === 'READY') ?? files[0]
}

export function ReconciliationWorkspace() {
  const navigate = useNavigate()
  const { uploads, jobs, settings, startReconciliation } = useWorkspace()

  const selectable = useMemo(
    () => uploads.filter((upload) =>
      (upload.status === 'READY' || upload.status === 'COMPLETED') &&
      jobs.some((job) => job.id === upload.jobId && job.status === 'QUEUED'),
    ),
    [uploads, jobs],
  )
  const bankFiles = useMemo(() => selectable.filter((upload) => upload.source === 'BANK'), [selectable])
  const internalFiles = useMemo(() => selectable.filter((upload) => upload.source === 'INTERNAL'), [selectable])

  const [bankUploadId, setBankUploadId] = useState(() => pickDefault(bankFiles)?.id ?? '')
  const [internalUploadId, setInternalUploadId] = useState(() => pickDefault(internalFiles)?.id ?? '')
  const [criteria, setCriteria] = useState<MatchingCriteria>(() => ({ ...settings.reconciliation.criteria }))
  const [dateTolerance, setDateTolerance] = useState(String(settings.reconciliation.dateToleranceDays))
  const [progress, setProgress] = useState({ open: false, percent: 0 })

  const bankValue = bankFiles.some((file) => file.id === bankUploadId) ? bankUploadId : ''
  const internalValue = internalFiles.some((file) => file.id === internalUploadId) ? internalUploadId : ''
  const bankUpload = bankFiles.find((file) => file.id === bankValue)
  const internalUpload = internalFiles.find((file) => file.id === internalValue)

  const toleranceDays = clamp(Number(dateTolerance || 0), 0, 30)
  const selectedCriteria = CRITERIA_OPTIONS.filter((option) => criteria[option.key]).map((option) => option.label)
  const canStart = Boolean(bankValue && internalValue) && !progress.open

  const toggleCriterion = (key: keyof MatchingCriteria) => {
    const next = { ...criteria, [key]: !criteria[key] }
    if (!Object.values(next).some(Boolean)) {
      toast.warning('Keep at least one matching criterion', {
        description: 'Reconciliation needs at least one field to compare between the two files.',
      })
      return
    }
    setCriteria(next)
  }

  const handleStart = async () => {
    if (!bankValue || !internalValue) return
    if (!bankUpload?.jobId || bankUpload.jobId !== internalUpload?.jobId) {
      toast.error('Files must belong to the same queued job')
      return
    }
    setProgress({ open: true, percent: 0 })
    try {
      const { run } = await startReconciliation({
        jobId: bankUpload.jobId,
        bankUploadId: bankValue,
        internalUploadId: internalValue,
        options: {
          criteria,
          dateToleranceDays: toleranceDays,
          amountTolerance: settings.reconciliation.amountTolerance,
        },
        onProgress: (percent) => setProgress({ open: true, percent }),
      })
      toast.success('Reconciliation complete', {
        description: `${run.id} · ${formatNumber(run.matched)} matched of ${formatNumber(run.totalRecords)} comparisons.`,
      })
      setProgress({ open: false, percent: 0 })
      navigate(`/reconciliation?run=${run.id}`)
    } catch (error) {
      setProgress({ open: false, percent: 0 })
      toast.error('Reconciliation could not start', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred while reading the files.',
      })
    }
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-4">
          <div>
            <CardTitle>Reconciliation Workspace</CardTitle>
            <CardDescription>Choose the two sources to compare and the fields that must agree.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pb-5">
          <div className="grid gap-x-4 gap-y-4 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <Label htmlFor="recon-bank-file" className="mb-1.5">
                Bank file
              </Label>
              <Select value={bankValue} onValueChange={setBankUploadId} disabled={bankFiles.length === 0}>
                <SelectTrigger id="recon-bank-file" aria-label="Bank file">
                  <SelectValue placeholder="No bank files available" />
                </SelectTrigger>
                <SelectContent>
                  {bankFiles.map((file) => (
                    <SelectItem key={file.id} value={file.id}>
                      {file.fileName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-3">
              <Label htmlFor="recon-internal-file" className="mb-1.5">
                Internal file
              </Label>
              <Select value={internalValue} onValueChange={setInternalUploadId} disabled={internalFiles.length === 0}>
                <SelectTrigger id="recon-internal-file" aria-label="Internal file">
                  <SelectValue placeholder="No internal files available" />
                </SelectTrigger>
                <SelectContent>
                  {internalFiles.map((file) => (
                    <SelectItem key={file.id} value={file.id}>
                      {file.fileName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-4">
              <span className="mb-1.5 block text-[12.5px] font-medium leading-none text-foreground">
                Matching criteria
              </span>
              <div
                role="group"
                aria-label="Matching criteria"
                className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-input bg-card px-3 py-1.5"
              >
                {CRITERIA_OPTIONS.map((option) => (
                  <label
                    key={option.key}
                    className="flex cursor-pointer select-none items-center gap-1.5 text-[12.5px] text-neutral-ink"
                  >
                    <Checkbox
                      checked={criteria[option.key]}
                      onCheckedChange={() => toggleCriterion(option.key)}
                      aria-label={`Match on ${option.label}`}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <Label htmlFor="recon-date-tolerance" className="mb-1.5">
                Date tolerance
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="recon-date-tolerance"
                  type="text"
                  inputMode="numeric"
                  value={dateTolerance}
                  onChange={(event) => setDateTolerance(event.target.value.replace(/[^\d]/g, '').slice(0, 2))}
                  onBlur={() => setDateTolerance(String(toleranceDays))}
                  className="w-[68px] text-center tabular-nums"
                  aria-describedby="recon-date-tolerance-hint"
                />
                <span id="recon-date-tolerance-hint" className="whitespace-nowrap text-[12.5px] text-muted-foreground">
                  ± days
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-[12.5px] text-muted-foreground">
              Comparing on <span className="font-medium text-neutral-ink">{selectedCriteria.join(', ')}</span>
              {criteria.date && (
                <>
                  {' '}
                  · dates within ±{toleranceDays} {toleranceDays === 1 ? 'day' : 'days'} are treated as the same
                </>
              )}
              .
            </p>
            <Button type="button" onClick={handleStart} disabled={!canStart}>
              <Play className="size-3.5" aria-hidden="true" />
              {progress.open ? 'Running reconciliation…' : 'Start reconciliation'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <ProcessingProgress
        open={progress.open}
        percent={progress.percent}
        bankFile={bankUpload?.fileName ?? ''}
        internalFile={internalUpload?.fileName ?? ''}
      />
    </>
  )
}
