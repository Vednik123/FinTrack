import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/shared/PageHeader'
import { SummaryStat } from '@/components/shared/SummaryStat'
import {
  DiscrepancyBreakdownChart,
  MatchedDistributionChart,
  SuccessTrendChart,
} from '@/components/reports/ReportCharts'
import { ReportTable } from '@/components/reports/ReportTable'
import { discrepancyBreakdown, reportTotals } from '@/data/mockReports'
import { useWorkspace } from '@/hooks/useWorkspace'
import { toCsv } from '@/lib/csv'
import { downloadFile, formatNumber, formatPercent } from '@/lib/utils'

export default function Reports() {
  const { runs, discrepancies } = useWorkspace()

  const completedRuns = runs.filter((run) => run.status === 'COMPLETED').length
  const processingRuns = runs.filter((run) => run.status === 'PROCESSING').length
  const failedRuns = runs.filter((run) => run.status === 'FAILED').length

  const unresolved = discrepancies.filter((discrepancy) => discrepancy.status !== 'RESOLVED')
  const openCount = unresolved.filter((discrepancy) => discrepancy.status === 'OPEN').length
  const reviewCount = unresolved.filter((discrepancy) => discrepancy.status === 'UNDER_REVIEW').length

  const overallMatchRate =
    reportTotals.transactionsProcessed > 0
      ? (reportTotals.matchedTransactions / reportTotals.transactionsProcessed) * 100
      : 0

  const handleExportSummary = () => {
    const csv = toCsv(
      [
        { metric: 'Total reconciliation runs', value: reportTotals.totalRuns },
        { metric: 'Completed runs', value: completedRuns },
        { metric: 'Overall match rate (%)', value: overallMatchRate.toFixed(2) },
        { metric: 'Total transactions processed', value: reportTotals.transactionsProcessed },
        { metric: 'Matched transactions', value: reportTotals.matchedTransactions },
        { metric: 'Unmatched transactions', value: reportTotals.unmatchedTransactions },
        { metric: 'Unresolved discrepancies', value: unresolved.length },
        { metric: 'Open discrepancies', value: openCount },
        { metric: 'Discrepancies under review', value: reviewCount },
        ...discrepancyBreakdown.map((item) => ({
          metric: `Discrepancy category: ${item.category}`,
          value: item.count,
        })),
      ],
      [
        { header: 'metric', value: (row) => row.metric },
        { header: 'value', value: (row) => row.value },
      ],
    )
    downloadFile('fintrack-reconciliation-summary.csv', csv)
    toast.success('Summary exported', { description: 'fintrack-reconciliation-summary.csv' })
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Review reconciliation performance and export operational reports."
        actions={
          <Button type="button" variant="outline" size="sm" onClick={handleExportSummary}>
            <Download className="size-3.5" aria-hidden="true" />
            Export summary CSV
          </Button>
        }
      />

      <section aria-label="Report totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <SummaryStat
            label="Total reconciliation runs"
            value={formatNumber(reportTotals.totalRuns)}
            hint={`${completedRuns} completed · ${processingRuns} processing · ${failedRuns} failed`}
          />
        </Card>
        <Card>
          <SummaryStat
            label="Overall match rate"
            value={formatPercent(overallMatchRate)}
            hint="Weighted across completed runs"
            tone="success"
          />
        </Card>
        <Card>
          <SummaryStat
            label="Total transactions processed"
            value={formatNumber(reportTotals.transactionsProcessed)}
            hint="Records compared in completed runs"
            tone="info"
          />
        </Card>
        <Card>
          <SummaryStat
            label="Total unresolved discrepancies"
            value={formatNumber(unresolved.length)}
            hint={`${openCount} open · ${reviewCount} under review`}
            tone="warning"
          />
        </Card>
      </section>

      <section aria-label="Reconciliation charts" className="grid gap-5 lg:grid-cols-12">
        <SuccessTrendChart className="lg:col-span-7" />
        <MatchedDistributionChart className="lg:col-span-5" />
        <DiscrepancyBreakdownChart className="lg:col-span-12" />
      </section>

      <ReportTable />
    </>
  )
}
