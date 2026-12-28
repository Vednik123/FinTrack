import { GitCompareArrows, Hourglass, ListFilter, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState } from '@/components/shared/EmptyState'
import { SearchInput } from '@/components/shared/SearchInput'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { TablePagination } from '@/components/shared/TablePagination'
import { RESULT_PAGE_SIZE, type ReconciliationState, type ResultFilter } from '@/hooks/useReconciliation'
import type { ReconciliationResult, RunStatus } from '@/types'
import { cn, formatCurrency, formatSignedCurrency } from '@/lib/utils'

const FILTER_TABS: Array<{ value: ResultFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'matched', label: 'Matched' },
  { value: 'mismatched', label: 'Mismatched' },
  { value: 'missing', label: 'Missing' },
  { value: 'duplicate', label: 'Duplicate' },
]

const DIFFERENCE_TONE: Partial<Record<ReconciliationResult['status'], string>> = {
  AMOUNT_MISMATCH: 'text-warning',
  MISSING_IN_BANK: 'text-danger',
  MISSING_IN_INTERNAL: 'text-danger',
  DATE_MISMATCH: 'text-primary',
}

interface ComparisonTableProps {
  state: ReconciliationState
  runStatus?: RunStatus
  onSelect: (result: ReconciliationResult) => void
}

export function ComparisonTable({ state, runStatus, onSelect }: ComparisonTableProps) {
  const {
    results,
    filterCounts,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    pagedResults,
    filteredCount,
    pageIndex,
    pageCount,
    setPageIndex,
  } = state

  const hasResults = results.length > 0
  const noFilterMatch = hasResults && pagedResults.length === 0

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        {hasResults ? (
          <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as ResultFilter)}>
            <TabsList aria-label="Filter comparison results by status">
              {FILTER_TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                  <span className="text-[11px] font-normal tabular-nums text-faint-foreground">
                    {filterCounts[tab.value]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : (
          <p className="text-[13px] font-semibold text-foreground">Comparison table</p>
        )}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search account or reference ID"
          ariaLabel="Search comparison records"
          className="w-full sm:w-[240px]"
        />
      </div>

      {!hasResults && (
        <EmptyState
          icon={runStatus === 'FAILED' ? TriangleAlert : runStatus === 'PROCESSING' ? Hourglass : GitCompareArrows}
          title={
            runStatus === 'FAILED'
              ? 'Run failed before producing comparisons'
              : runStatus === 'PROCESSING'
                ? 'Run is still processing'
                : 'No comparison records for this run'
          }
          description={
            runStatus === 'FAILED'
              ? 'Correct the source file problem and start a new reconciliation from the workspace above.'
              : runStatus === 'PROCESSING'
                ? 'Comparison records will appear here as soon as the matching step completes.'
                : 'Comparison detail is not stored for this run. Start a new reconciliation from the workspace above to generate a fresh set of results.'
          }
        />
      )}

      {hasResults && (
        <>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Account ID</TableHead>
                <TableHead>Bank Transaction ID</TableHead>
                <TableHead>Internal Reference ID</TableHead>
                <TableHead className="text-right">Bank Amount</TableHead>
                <TableHead className="text-right">Internal Amount</TableHead>
                <TableHead className="text-right">Difference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            {!noFilterMatch && (
              <TableBody>
                {pagedResults.map((result) => {
                  const showDifference =
                    result.status !== 'MATCHED' && result.status !== 'DUPLICATE' && result.difference !== 0
                  return (
                    <TableRow key={result.id} onClick={() => onSelect(result)} className="cursor-pointer">
                      <TableCell className="font-medium text-foreground">{result.accountId}</TableCell>
                      <TableCell>
                        {result.bankTransactionId ? (
                          <span className="text-neutral-ink">{result.bankTransactionId}</span>
                        ) : (
                          <span className="text-faint-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {result.internalReferenceId ? (
                          <span className="text-neutral-ink">{result.internalReferenceId}</span>
                        ) : (
                          <span className="text-faint-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {result.bankAmount !== null ? (
                          formatCurrency(result.bankAmount, result.currency)
                        ) : (
                          <span className="text-faint-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {result.internalAmount !== null ? (
                          formatCurrency(result.internalAmount, result.currency)
                        ) : (
                          <span className="text-faint-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'text-right font-medium tabular-nums',
                          showDifference ? DIFFERENCE_TONE[result.status] ?? 'text-neutral-ink' : 'font-normal text-muted-foreground',
                        )}
                      >
                        {showDifference ? formatSignedCurrency(result.difference, result.currency) : '—'}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={result.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="text-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                          onClick={(event) => {
                            event.stopPropagation()
                            onSelect(result)
                          }}
                          aria-label={`Compare records for ${result.accountId}`}
                        >
                          Compare
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            )}
          </Table>

          {noFilterMatch && (
            <div className="border-t border-border">
              <EmptyState
                icon={ListFilter}
                title="No records match this filter"
                description="Try a different status tab or clear the search to see the full comparison table."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStatusFilter('all')
                      setSearch('')
                    }}
                  >
                    Show all records
                  </Button>
                }
              />
            </div>
          )}

          {!noFilterMatch && (
            <TablePagination
              pageIndex={pageIndex}
              pageCount={pageCount}
              pageSize={RESULT_PAGE_SIZE}
              total={filteredCount}
              onPageChange={setPageIndex}
              itemLabel="records"
            />
          )}
        </>
      )}
    </Card>
  )
}
