import { useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/shared/PageHeader'
import { SummaryStat } from '@/components/shared/SummaryStat'
import { DiscrepancyTable } from '@/components/discrepancies/DiscrepancyTable'
import { DiscrepancyDrawer } from '@/components/discrepancies/DiscrepancyDrawer'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { DiscrepancyStatus, DiscrepancyType } from '@/types'
import { formatNumber, formatPercent } from '@/lib/utils'

export default function Discrepancies() {
  const { discrepancies } = useWorkspace()
  const [statusFilter, setStatusFilter] = useState<'ALL' | DiscrepancyStatus>('ALL')
  const [typeFilter, setTypeFilter] = useState<'ALL' | DiscrepancyType>('ALL')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const counts = useMemo(() => {
    const byStatus: Record<'ALL' | DiscrepancyStatus, number> = {
      ALL: discrepancies.length,
      OPEN: 0,
      UNDER_REVIEW: 0,
      RESOLVED: 0,
    }
    let amountMismatches = 0
    let missingTransactions = 0
    for (const discrepancy of discrepancies) {
      byStatus[discrepancy.status] += 1
      if (discrepancy.type === 'AMOUNT_MISMATCH') amountMismatches += 1
      if (discrepancy.type === 'MISSING_IN_BANK' || discrepancy.type === 'MISSING_IN_INTERNAL') {
        missingTransactions += 1
      }
    }
    return { byStatus, amountMismatches, missingTransactions }
  }, [discrepancies])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return discrepancies
      .filter((discrepancy) => {
        if (statusFilter !== 'ALL' && discrepancy.status !== statusFilter) return false
        if (typeFilter !== 'ALL' && discrepancy.type !== typeFilter) return false
        if (!query) return true
        return (
          discrepancy.id.toLowerCase().includes(query) ||
          discrepancy.accountId.toLowerCase().includes(query) ||
          (discrepancy.bankTransactionId ?? '').toLowerCase().includes(query) ||
          (discrepancy.internalReferenceId ?? '').toLowerCase().includes(query)
        )
      })
      .slice()
      .sort((a, b) => b.createdDate.localeCompare(a.createdDate) || b.id.localeCompare(a.id))
  }, [discrepancies, statusFilter, typeFilter, search])

  const total = discrepancies.length
  const resolved = counts.byStatus.RESOLVED

  const clearFilters = () => {
    setStatusFilter('ALL')
    setTypeFilter('ALL')
    setSearch('')
  }

  const selected = discrepancies.find((discrepancy) => discrepancy.id === selectedId) ?? null

  return (
    <>
      <PageHeader
        title="Discrepancies"
        description="Review and investigate transactions that require attention."
      />

      <section aria-label="Discrepancy summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <SummaryStat
            label="Open discrepancies"
            value={formatNumber(counts.byStatus.OPEN)}
            hint="Awaiting investigation"
            tone="warning"
          />
        </Card>
        <Card>
          <SummaryStat
            label="Resolved"
            value={formatNumber(resolved)}
            hint={total > 0 ? `${formatPercent((resolved / total) * 100, 1)} of all discrepancies` : 'No discrepancies yet'}
            tone="success"
          />
        </Card>
        <Card>
          <SummaryStat
            label="Amount mismatches"
            value={formatNumber(counts.amountMismatches)}
            hint="Value differences between sources"
            tone="info"
          />
        </Card>
        <Card>
          <SummaryStat
            label="Missing transactions"
            value={formatNumber(counts.missingTransactions)}
            hint="No counterpart in one source"
            tone="danger"
          />
        </Card>
      </section>

      <DiscrepancyTable
        items={filtered}
        totalCount={total}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        search={search}
        onSearchChange={setSearch}
        statusCounts={counts.byStatus}
        onSelect={(discrepancy) => {
          setSelectedId(discrepancy.id)
          setDrawerOpen(true)
        }}
        onClearFilters={clearFilters}
      />

      <DiscrepancyDrawer discrepancy={selected} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </>
  )
}
