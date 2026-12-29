import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Download, FileBarChart, Hourglass, Info, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ReconciliationWorkspace } from '@/components/reconciliation/ReconciliationWorkspace'
import { ReconciliationSummary } from '@/components/reconciliation/ReconciliationSummary'
import { ComparisonTable } from '@/components/reconciliation/ComparisonTable'
import { ComparisonDrawer } from '@/components/reconciliation/ComparisonDrawer'
import { useReconciliation } from '@/hooks/useReconciliation'
import type { ReconciliationResult } from '@/types'
import { toCsv } from '@/lib/csv'
import { downloadFile, formatDateTime, formatNumber } from '@/lib/utils'

export default function Reconciliation() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedRunId = searchParams.get('run')
  const state = useReconciliation(requestedRunId)
  const [selected, setSelected] = useState<ReconciliationResult | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const {
    activeRun,
    results,
    summary,
    runNotFound,
    latestRun,
    isRequestedRun,
    resultsLoading,
    resultsError,
    retryResults,
  } = state

  const matchRate =
    activeRun && activeRun.totalRecords > 0 ? (activeRun.matched / activeRun.totalRecords) * 100 : null
  const runHasNoResults =
    activeRun !== null &&
    activeRun.status === 'COMPLETED' &&
    !resultsLoading &&
    !resultsError &&
    results.length === 0
  const viewingLatest = Boolean(activeRun && latestRun && activeRun.id === latestRun.id)

  const handleSelect = (result: ReconciliationResult) => {
    setSelected(result)
    setDrawerOpen(true)
  }

  const handleExport = () => {
    if (!activeRun || results.length === 0) return
    const csv = toCsv(results, [
      { header: 'account_id', value: (row) => row.accountId },
      { header: 'bank_transaction_id', value: (row) => row.bankTransactionId ?? '' },
      { header: 'internal_reference_id', value: (row) => row.internalReferenceId ?? '' },
      { header: 'bank_amount', value: (row) => row.bankAmount ?? '' },
      { header: 'internal_amount', value: (row) => row.internalAmount ?? '' },
      { header: 'difference', value: (row) => row.difference },
      { header: 'currency', value: (row) => row.currency },
      { header: 'bank_date', value: (row) => row.bankDate ?? '' },
      { header: 'internal_date', value: (row) => row.internalDate ?? '' },
      { header: 'status', value: (row) => row.status },
    ])
    downloadFile(`reconciliation-${activeRun.id}.csv`, csv)
    toast.success('Comparison results exported', {
      description: `reconciliation-${activeRun.id}.csv · ${formatNumber(results.length)} rows`,
    })
  }

  return (
    <>
      <PageHeader
        title="Reconciliation"
        description="Compare financial records across external and internal systems."
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={handleExport} disabled={results.length === 0}>
              <Download className="size-3.5" aria-hidden="true" />
              Export CSV
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => navigate('/reports')}>
              <FileBarChart className="size-3.5" aria-hidden="true" />
              View full report
            </Button>
          </>
        }
      />

      {runNotFound && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warning/20 bg-warning-soft/60 px-4 py-3 text-[12.5px] text-neutral-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            Run <span className="font-medium">{requestedRunId}</span> could not be found. Showing results for the latest
            completed run{activeRun ? `, ${activeRun.id}` : ''}.
          </p>
        </div>
      )}

      {activeRun && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-border bg-card px-5 py-3 text-[12.5px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <span className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-foreground">{activeRun.id}</span>
            <StatusBadge status={activeRun.status} />
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="text-neutral-ink">{activeRun.bankFile}</span>
            <span aria-hidden="true">↔</span>
            <span className="text-neutral-ink">{activeRun.internalFile}</span>
          </span>
          <span className="text-muted-foreground">{formatDateTime(activeRun.date)}</span>
          {activeRun.status === 'COMPLETED' && matchRate !== null && (
            <span className="text-muted-foreground">
              Match rate <span className="font-medium tabular-nums text-foreground">{matchRate.toFixed(2)}%</span>
            </span>
          )}
          {activeRun.status === 'COMPLETED' && (
            <span className="text-muted-foreground">
              Discrepancies{' '}
              <span className="font-medium tabular-nums text-warning">{formatNumber(activeRun.discrepancies)}</span>
            </span>
          )}
          {!viewingLatest && latestRun && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="ml-auto"
              onClick={() => navigate('/reconciliation')}
            >
              View latest results
            </Button>
          )}
          {isRequestedRun && viewingLatest && <span className="ml-auto text-[11.5px] text-faint-foreground">Latest run</span>}
        </div>
      )}

      {activeRun?.status === 'PROCESSING' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-info-soft/60 px-4 py-3 text-[12.5px] text-neutral-ink">
          <Hourglass className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            {activeRun.note ?? 'This run is still processing.'} Comparison records will appear here once matching
            completes. Progress is tracked under Processing Jobs.
          </p>
        </div>
      )}

      {activeRun?.status === 'FAILED' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-danger/15 bg-danger-soft/60 px-4 py-3 text-[12.5px] text-neutral-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
          <p>
            This run failed before any records were compared.{' '}
            {activeRun.note ?? 'Check the source file format and start a new reconciliation.'}
          </p>
        </div>
      )}

      {runHasNoResults && (
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/70 px-4 py-3 text-[12.5px] text-neutral-ink">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <p>
            No line-level comparison records were returned for {activeRun?.id}.
          </p>
        </div>
      )}

      {resultsLoading && (
        <div className="rounded-xl border border-border bg-muted/70 px-4 py-3 text-[12.5px] text-muted-foreground" role="status">
          Loading comparison results…
        </div>
      )}

      {resultsError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-danger/15 bg-danger-soft/60 px-4 py-3 text-[12.5px] text-neutral-ink" role="alert">
          <span>Comparison results could not be loaded: {resultsError}</span>
          <Button type="button" variant="outline" size="xs" onClick={retryResults}>
            Retry
          </Button>
        </div>
      )}

      <ReconciliationWorkspace />

      {results.length > 0 && <ReconciliationSummary summary={summary} />}

      <ComparisonTable state={state} runStatus={activeRun?.status} onSelect={handleSelect} />

      <ComparisonDrawer result={selected} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </>
  )
}
