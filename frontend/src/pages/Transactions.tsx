import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CloudUpload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/shared/PageHeader'
import { SummaryStat } from '@/components/shared/SummaryStat'
import { TransactionTable } from '@/components/transactions/TransactionTable'
import { TransactionDetails } from '@/components/transactions/TransactionDetails'
import { useTransactions } from '@/hooks/useTransactions'
import type { Transaction } from '@/types'
import { formatNumber, formatPercent } from '@/lib/utils'

export default function Transactions() {
  const state = useTransactions()
  const [selected, setSelected] = useState<Transaction | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const { total, matched, unmatched } = state.summary
  const matchRate = total > 0 ? (matched / total) * 100 : 0
  const unmatchedRate = total > 0 ? (unmatched / total) * 100 : 0

  const handleSelect = (transaction: Transaction) => {
    setSelected(transaction)
    setDetailsOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        description="View and manage imported financial transaction records."
        actions={
          <Button asChild size="sm">
            <Link to="/upload">
              <CloudUpload className="size-3.5" aria-hidden="true" />
              Upload files
            </Link>
          </Button>
        }
      />

      <Card className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <SummaryStat
          label="Total records"
          value={state.isLoading ? '—' : formatNumber(total)}
          hint="Imported across bank and internal sources"
        />
        <SummaryStat
          label="Matched records"
          value={state.isLoading ? '—' : formatNumber(matched)}
          hint={`${formatPercent(matchRate, 1)} of total records`}
          tone="success"
        />
        <SummaryStat
          label="Unmatched records"
          value={state.isLoading ? '—' : formatNumber(unmatched)}
          hint={`${formatPercent(unmatchedRate, 1)} require review`}
          tone="warning"
        />
      </Card>

      {state.error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger">
          <span>{state.error}</span>
          <Button type="button" size="sm" variant="outline" onClick={state.reload}>Retry</Button>
        </div>
      )}

      <TransactionTable state={state} onSelect={handleSelect} />

      <TransactionDetails transaction={selected} open={detailsOpen} onOpenChange={setDetailsOpen} />
    </>
  )
}
