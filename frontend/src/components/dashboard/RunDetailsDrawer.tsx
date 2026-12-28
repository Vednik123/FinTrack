import { useNavigate } from 'react-router-dom'
import { Download, ExternalLink, Info, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { DetailDrawer, DetailList, DrawerSection } from '@/components/shared/DetailDrawer'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { ReconciliationRun } from '@/types'
import { toCsv } from '@/lib/csv'
import { downloadFile, formatDateTime, formatDuration, formatNumber } from '@/lib/utils'

interface RunDetailsDrawerProps {
  run: ReconciliationRun | null
  onOpenChange: (open: boolean) => void
}

export function RunDetailsDrawer({ run, onOpenChange }: RunDetailsDrawerProps) {
  const navigate = useNavigate()

  if (!run) {
    return <DetailDrawer open={false} onOpenChange={onOpenChange} title="Run details">{null}</DetailDrawer>
  }

  const matchRate = run.totalRecords > 0 ? (run.matched / run.totalRecords) * 100 : null
  const discrepancyRate = run.totalRecords > 0 ? (run.discrepancies / run.totalRecords) * 100 : null

  const handleDownload = () => {
    const csv = toCsv([run], [
      { header: 'run_id', value: (row) => row.id },
      { header: 'bank_file', value: (row) => row.bankFile },
      { header: 'internal_file', value: (row) => row.internalFile },
      { header: 'status', value: (row) => row.status },
      { header: 'total_records', value: (row) => row.totalRecords },
      { header: 'matched', value: (row) => row.matched },
      { header: 'discrepancies', value: (row) => row.discrepancies },
      { header: 'match_rate_percent', value: (row) => (row.totalRecords ? ((row.matched / row.totalRecords) * 100).toFixed(2) : '') },
      { header: 'date', value: (row) => row.date },
    ])
    downloadFile(`reconciliation-${run.id}.csv`, csv)
    toast.success('Run summary downloaded', { description: `reconciliation-${run.id}.csv` })
  }

  return (
    <DetailDrawer
      open
      onOpenChange={onOpenChange}
      title={run.id}
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <StatusBadge status={run.status} />
          <span>{formatDateTime(run.date)}</span>
        </span>
      }
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={handleDownload}>
            <Download className="size-3.5" aria-hidden="true" />
            Download CSV
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onOpenChange(false)
              navigate(`/reconciliation?run=${run.id}`)
            }}
          >
            Open in reconciliation
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Button>
        </>
      }
    >
      <DrawerSection title="Run overview">
        <DetailList
          items={[
            { label: 'Run ID', value: <span className="font-medium">{run.id}</span> },
            { label: 'Status', value: <StatusBadge status={run.status} /> },
            { label: 'Started', value: formatDateTime(run.date) },
            { label: 'Duration', value: formatDuration(run.durationSeconds) },
            { label: 'Bank file', value: run.bankFile },
            { label: 'Internal file', value: run.internalFile },
          ]}
        />
      </DrawerSection>

      <DrawerSection title="Results">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-border bg-[#fbfcfd] px-3 py-2.5">
            <p className="text-[11.5px] text-muted-foreground">Total records</p>
            <p className="mt-1 text-[17px] font-semibold leading-6 tabular-nums text-foreground">
              {formatNumber(run.totalRecords)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-[#fbfcfd] px-3 py-2.5">
            <p className="text-[11.5px] text-muted-foreground">Matched</p>
            <p className="mt-1 text-[17px] font-semibold leading-6 tabular-nums text-success">
              {formatNumber(run.matched)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-[#fbfcfd] px-3 py-2.5">
            <p className="text-[11.5px] text-muted-foreground">Discrepancies</p>
            <p className="mt-1 text-[17px] font-semibold leading-6 tabular-nums text-warning">
              {formatNumber(run.discrepancies)}
            </p>
          </div>
        </div>

        {run.status === 'COMPLETED' && matchRate !== null && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-muted-foreground">Match rate</span>
              <span className="font-medium tabular-nums text-foreground">
                {matchRate.toFixed(2)}%
                {discrepancyRate !== null && (
                  <span className="ml-2 font-normal text-muted-foreground">
                    {discrepancyRate.toFixed(2)}% discrepancies
                  </span>
                )}
              </span>
            </div>
            <Progress value={matchRate} className="mt-2 h-2" indicatorClassName="bg-success" />
          </div>
        )}

        {run.status === 'PROCESSING' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-info-soft bg-info-soft/60 px-3 py-2.5 text-[12.5px] text-primary-soft-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{run.note ?? 'This run is still processing. Results will appear here once matching completes.'}</p>
          </div>
        )}

        {run.status === 'FAILED' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger/15 bg-danger-soft/70 px-3 py-2.5 text-[12.5px] text-danger">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              {run.note ?? 'The run could not be completed. Fix the source file and start a new reconciliation.'}
            </p>
          </div>
        )}
      </DrawerSection>
    </DetailDrawer>
  )
}
