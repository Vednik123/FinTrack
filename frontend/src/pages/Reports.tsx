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
import { useWorkspace } from '@/hooks/useWorkspace'
import { toCsv } from '@/lib/csv'
import { downloadFile, formatNumber, formatPercent } from '@/lib/utils'

export default function Reports() {
  const { runs, discrepancies, successTrend } = useWorkspace()

  const completedRuns = runs.filter((run) => run.status === 'COMPLETED').length
  const processingRuns = runs.filter((run) => run.status === 'PROCESSING').length
  const failedRuns = runs.filter((run) => run.status === 'FAILED').length

  const unresolved = discrepancies.filter((discrepancy) => discrepancy.status !== 'RESOLVED')
  const openCount = unresolved.filter((discrepancy) => discrepancy.status === 'OPEN').length
  const reviewCount = unresolved.filter((discrepancy) => discrepancy.status === 'UNDER_REVIEW').length
  const transactionsProcessed = runs
    .filter((run) => run.status === 'COMPLETED')
    .reduce((sum, run) => sum + run.totalRecords, 0)
  const matchedTransactions = runs
    .filter((run) => run.status === 'COMPLETED')
    .reduce((sum, run) => sum + run.matched, 0)
  const unmatchedTransactions = Math.max(0, transactionsProcessed - matchedTransactions)

  const overallMatchRate =
    transactionsProcessed > 0
      ? (matchedTransactions / transactionsProcessed) * 100
      : 0
  const discrepancyBreakdown = [
    { category: 'Amount mismatch', count: discrepancies.filter((item) => item.type === 'AMOUNT_MISMATCH').length, color: '#D08A24' },
    { category: 'Date mismatch', count: discrepancies.filter((item) => item.type === 'DATE_MISMATCH').length, color: '#7B6AC8' },
    { category: 'Missing entries', count: discrepancies.filter((item) => item.type === 'MISSING_IN_BANK' || item.type === 'MISSING_IN_INTERNAL').length, color: '#D35D5B' },
    { category: 'Review required', count: discrepancies.filter((item) => item.type === 'REVIEW_REQUIRED').length, color: '#9B651B' },
    { category: 'Duplicates', count: discrepancies.filter((item) => item.type === 'DUPLICATE').length, color: '#315EAB' },
  ]

  const handleExportSummary = () => {
    const csv = toCsv(
      [
        { metric: 'Total reconciliation runs', value: runs.length },
        { metric: 'Completed runs', value: completedRuns },
        { metric: 'Overall match rate (%)', value: overallMatchRate.toFixed(2) },
        { metric: 'Total transactions processed', value: transactionsProcessed },
        { metric: 'Matched transactions', value: matchedTransactions },
        { metric: 'Unmatched transactions', value: unmatchedTransactions },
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
            value={formatNumber(runs.length)}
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
            value={formatNumber(transactionsProcessed)}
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
        <SuccessTrendChart className="lg:col-span-7" data={successTrend} />
        <MatchedDistributionChart
          className="lg:col-span-5"
          matched={matchedTransactions}
          unmatched={unmatchedTransactions}
        />
        <DiscrepancyBreakdownChart className="lg:col-span-12" data={discrepancyBreakdown} />
      </section>

      <ReportTable />
    </>
  )
}
