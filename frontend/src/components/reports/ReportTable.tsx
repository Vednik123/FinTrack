import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { Discrepancy, ReconciliationRun, Report } from '@/types'
import { toCsv } from '@/lib/csv'
import { downloadFile, formatDateTime, formatNumber } from '@/lib/utils'

function buildRunCsv(run: ReconciliationRun) {
  return toCsv([run], [
    { header: 'run_id', value: (row) => row.id },
    { header: 'bank_file', value: (row) => row.bankFile },
    { header: 'internal_file', value: (row) => row.internalFile },
    { header: 'status', value: (row) => row.status },
    { header: 'total_records', value: (row) => row.totalRecords },
    { header: 'matched', value: (row) => row.matched },
    { header: 'discrepancies', value: (row) => row.discrepancies },
    {
      header: 'match_rate_percent',
      value: (row) => (row.totalRecords > 0 ? ((row.matched / row.totalRecords) * 100).toFixed(2) : ''),
    },
    { header: 'duration_seconds', value: (row) => row.durationSeconds ?? '' },
    { header: 'run_date', value: (row) => row.date },
    { header: 'note', value: (row) => row.note ?? '' },
  ])
}

function buildDiscrepancyCsv(discrepancies: Discrepancy[]) {
  return toCsv(discrepancies, [
    { header: 'discrepancy_id', value: (row) => row.id },
    { header: 'run_id', value: (row) => row.runId },
    { header: 'account_id', value: (row) => row.accountId },
    { header: 'bank_transaction_id', value: (row) => row.bankTransactionId ?? '' },
    { header: 'internal_reference_id', value: (row) => row.internalReferenceId ?? '' },
    { header: 'type', value: (row) => row.type },
    { header: 'bank_amount', value: (row) => row.bankAmount ?? '' },
    { header: 'internal_amount', value: (row) => row.internalAmount ?? '' },
    { header: 'difference', value: (row) => row.difference },
    { header: 'currency', value: (row) => row.currency },
    { header: 'status', value: (row) => row.status },
    { header: 'created_date', value: (row) => row.createdDate },
    { header: 'resolution_note', value: (row) => row.resolutionNote ?? '' },
  ])
}

export function ReportTable() {
  const { reports, runs, discrepancies } = useWorkspace()

  const handleDownload = (report: Report) => {
    if (report.status !== 'COMPLETED') return
    const run = runs.find((item) => item.id === report.runId)
    const relatedDiscrepancies = discrepancies.filter((item) => item.runId === report.runId)

    let csv: string
    if (report.type === 'Discrepancy Report') {
      csv = relatedDiscrepancies.length > 0 ? buildDiscrepancyCsv(relatedDiscrepancies) : 'discrepancy_id,note\n'
    } else if (report.type === 'Diagnostic') {
      csv = run ? buildRunCsv(run) : 'message\nNo diagnostic data recorded.\n'
    } else {
      csv = run ? buildRunCsv(run) : 'message\nNo run data recorded.\n'
    }

    const fileName = `fintrack-${report.id.toLowerCase()}.csv`
    downloadFile(fileName, csv)
    toast.success('Report downloaded', {
      description: `${fileName}${report.type === 'Discrepancy Report' && relatedDiscrepancies.length > 0 ? ` · ${relatedDiscrepancies.length} discrepancies` : ''}`,
    })
  }

  return (
    <Card className="overflow-hidden">
      <div className="px-5 pb-4 pt-4">
        <h3 className="text-[14px] font-semibold leading-5 tracking-[-0.005em] text-foreground">Available Run Exports</h3>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">
          CSV exports are generated on demand from persisted reconciliation and discrepancy data.
        </p>
      </div>
      <div className="border-t border-border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Run summary</TableHead>
              <TableHead>Source files</TableHead>
              <TableHead>Reconciliation Run</TableHead>
              <TableHead>Run date</TableHead>
              <TableHead className="text-right">Total Records</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Download</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((report) => {
              const downloadable = report.status === 'COMPLETED'
              return (
                <TableRow key={report.id}>
                  <TableCell className="font-medium text-foreground">{report.id}</TableCell>
                  <TableCell>
                    <span className="text-neutral-ink">{report.name}</span>
                  </TableCell>
                  <TableCell className="text-neutral-ink">{report.runId}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(report.generatedAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {report.totalRecords > 0 ? formatNumber(report.totalRecords) : '—'}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={report.status}
                      label={report.status === 'PROCESSING' ? 'Processing' : report.status === 'COMPLETED' ? 'Completed' : 'Failed'}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => handleDownload(report)}
                      disabled={!downloadable}
                      className="text-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                      aria-label={downloadable ? `Download ${report.name}` : `${report.name} is still processing`}
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      {downloadable ? 'CSV' : 'Pending'}
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}
