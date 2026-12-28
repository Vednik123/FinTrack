import { useState } from 'react'
import { ArrowLeftRight, ArrowUpRight, CircleCheck, ListChecks, RefreshCw, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/PageHeader'
import { ToneDot } from '@/components/shared/StatusBadge'
import { StatCard } from '@/components/dashboard/StatCard'
import { ActivityChart } from '@/components/dashboard/ActivityChart'
import { ReconciliationChart } from '@/components/dashboard/ReconciliationChart'
import { RecentRunsTable } from '@/components/dashboard/RecentRunsTable'
import { dashboardMetrics } from '@/data/mockTransactions'
import { useWorkspace } from '@/hooks/useWorkspace'
import { cn, formatNumber, sleep } from '@/lib/utils'

export default function Dashboard() {
  const { jobs } = useWorkspace()
  const [refreshing, setRefreshing] = useState(false)

  const processingJobs = jobs.filter((job) => job.status === 'PROCESSING').length
  const totalJobs = jobs.length

  const handleRefresh = async () => {
    setRefreshing(true)
    await sleep(600)
    setRefreshing(false)
    toast.success('Dashboard refreshed', { description: 'Transaction activity and reconciliation figures are up to date.' })
  }

  return (
    <>
      <PageHeader
        title="Overview"
        description="Monitor transaction activity and reconciliation performance."
        actions={
          <Button type="button" variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Transactions"
          value={formatNumber(dashboardMetrics.totalTransactions)}
          icon={ArrowLeftRight}
          supporting={
            <>
              <span className="inline-flex items-center gap-0.5 font-medium text-success">
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
                {dashboardMetrics.totalTransactionsChange}%
              </span>
              <span>compared to last month</span>
            </>
          }
        />
        <StatCard
          label="Successfully Matched"
          value={formatNumber(dashboardMetrics.matchedTransactions)}
          icon={CircleCheck}
          supporting={
            <>
              <ToneDot tone="success" />
              <span>
                <span className="font-medium text-success">{dashboardMetrics.matchRate}%</span> match rate
              </span>
            </>
          }
        />
        <StatCard
          label="Discrepancies"
          value={formatNumber(dashboardMetrics.discrepancies)}
          icon={TriangleAlert}
          supporting={
            <>
              <ToneDot tone="warning" />
              <span>
                <span className="font-medium text-warning">{dashboardMetrics.discrepancyRate}%</span> of total transactions
              </span>
            </>
          }
        />
        <StatCard
          label="Processing Jobs"
          value={formatNumber(totalJobs)}
          icon={ListChecks}
          supporting={
            <>
              <ToneDot tone="info" />
              <span>
                <span className="font-medium text-foreground">{processingJobs}</span> currently processing
              </span>
            </>
          }
        />
      </section>

      <section aria-label="Transaction activity and reconciliation summary" className="grid gap-5 lg:grid-cols-12">
        <ActivityChart className="lg:col-span-7 xl:col-span-8" />
        <ReconciliationChart className="lg:col-span-5 xl:col-span-4" />
      </section>

      <RecentRunsTable />
    </>
  )
}
