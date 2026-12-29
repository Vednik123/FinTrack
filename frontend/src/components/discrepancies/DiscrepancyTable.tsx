import { CircleCheck, ListFilter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState } from '@/components/shared/EmptyState'
import { SearchInput } from '@/components/shared/SearchInput'
import { StatusBadge, STATUS_TONES, ToneDot, statusLabel } from '@/components/shared/StatusBadge'
import type { Discrepancy, DiscrepancyStatus, DiscrepancyType } from '@/types'
import { cn, formatCurrency, formatDate, formatSignedCurrency } from '@/lib/utils'

const STATUS_TABS: Array<{ value: 'ALL' | DiscrepancyStatus; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'RESOLVED', label: 'Resolved' },
]

const TYPE_OPTIONS: Array<{ value: DiscrepancyType; label: string }> = [
  { value: 'AMOUNT_MISMATCH', label: 'Amount mismatch' },
  { value: 'DATE_MISMATCH', label: 'Date mismatch' },
  { value: 'REVIEW_REQUIRED', label: 'Review required' },
  { value: 'MISSING_IN_BANK', label: 'Missing in bank' },
  { value: 'MISSING_IN_INTERNAL', label: 'Missing in internal' },
  { value: 'DUPLICATE', label: 'Duplicate' },
]

const DIFFERENCE_TONE: Partial<Record<DiscrepancyType, string>> = {
  AMOUNT_MISMATCH: 'text-warning',
  REVIEW_REQUIRED: 'text-warning',
  MISSING_IN_BANK: 'text-danger',
  MISSING_IN_INTERNAL: 'text-danger',
  DATE_MISMATCH: 'text-primary',
}

interface DiscrepancyTableProps {
  items: Discrepancy[]
  totalCount: number
  statusFilter: 'ALL' | DiscrepancyStatus
  onStatusFilterChange: (value: 'ALL' | DiscrepancyStatus) => void
  typeFilter: 'ALL' | DiscrepancyType
  onTypeFilterChange: (value: 'ALL' | DiscrepancyType) => void
  search: string
  onSearchChange: (value: string) => void
  statusCounts: Record<'ALL' | DiscrepancyStatus, number>
  onSelect: (discrepancy: Discrepancy) => void
  onClearFilters: () => void
}

export function DiscrepancyTable({
  items,
  totalCount,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
  search,
  onSearchChange,
  statusCounts,
  onSelect,
  onClearFilters,
}: DiscrepancyTableProps) {
  const filtersActive = statusFilter !== 'ALL' || typeFilter !== 'ALL' || search.trim() !== ''
  const headCell = 'px-2.5 first:pl-4 last:pr-4 whitespace-normal align-bottom leading-4'
  const bodyCell = 'px-2.5 first:pl-4 last:pr-4'

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <Tabs
          value={statusFilter}
          onValueChange={(value) => onStatusFilterChange(value as 'ALL' | DiscrepancyStatus)}
        >
          <TabsList aria-label="Filter discrepancies by status">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                <span className="text-[11px] font-normal tabular-nums text-faint-foreground">
                  {statusCounts[tab.value]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={typeFilter}
            onValueChange={(value) => onTypeFilterChange(value as 'ALL' | DiscrepancyType)}
          >
            <SelectTrigger className="w-[168px]" aria-label="Filter by discrepancy type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              {TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <SearchInput
            value={search}
            onChange={onSearchChange}
            placeholder="Search ID or account"
            ariaLabel="Search discrepancies by ID, account or reference"
            className="w-full sm:w-[220px]"
          />
        </div>
      </div>

      {items.length === 0 ? (
        totalCount === 0 ? (
          <EmptyState
            icon={CircleCheck}
            title="No discrepancies recorded"
            description="Run a reconciliation to surface mismatched, missing or duplicate transactions."
          />
        ) : (
          <EmptyState
            icon={ListFilter}
            title="No discrepancies match your filters"
            description="Try a different status, discrepancy type or search term."
            action={
              <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
                Clear filters
              </Button>
            }
          />
        )
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={headCell}>Discrepancy ID</TableHead>
              <TableHead className={headCell}>Account ID</TableHead>
              <TableHead className={headCell}>Bank Transaction ID</TableHead>
              <TableHead className={headCell}>Internal Reference ID</TableHead>
              <TableHead className={headCell}>Discrepancy Type</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Bank Amount</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Internal Amount</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Difference</TableHead>
              <TableHead className={headCell}>Status</TableHead>
              <TableHead className={headCell}>Created Date</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((discrepancy) => {
              const showDifference = discrepancy.difference !== 0
              return (
                <TableRow key={discrepancy.id} onClick={() => onSelect(discrepancy)} className="cursor-pointer">
                  <TableCell className={cn(bodyCell, 'font-medium text-foreground')}>{discrepancy.id}</TableCell>
                  <TableCell className={cn(bodyCell, 'text-neutral-ink')}>{discrepancy.accountId}</TableCell>
                  <TableCell className={cn(bodyCell, 'text-neutral-ink')}>
                    {discrepancy.bankTransactionId ?? <span className="text-faint-foreground">—</span>}
                  </TableCell>
                  <TableCell className={cn(bodyCell, 'text-neutral-ink')}>
                    {discrepancy.internalReferenceId ?? <span className="text-faint-foreground">—</span>}
                  </TableCell>
                  <TableCell className={bodyCell}>
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-neutral-ink">
                      <ToneDot tone={STATUS_TONES[discrepancy.type] ?? 'neutral'} />
                      {statusLabel(discrepancy.type)}
                    </span>
                  </TableCell>
                  <TableCell className={cn(bodyCell, 'text-right tabular-nums')}>
                    {discrepancy.bankAmount !== null ? (
                      formatCurrency(discrepancy.bankAmount, discrepancy.currency)
                    ) : (
                      <span className="text-faint-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className={cn(bodyCell, 'text-right tabular-nums')}>
                    {discrepancy.internalAmount !== null ? (
                      formatCurrency(discrepancy.internalAmount, discrepancy.currency)
                    ) : (
                      <span className="text-faint-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell
                    className={cn(
                      bodyCell,
                      'text-right font-medium tabular-nums',
                      showDifference ? DIFFERENCE_TONE[discrepancy.type] ?? 'text-neutral-ink' : 'font-normal text-muted-foreground',
                    )}
                  >
                    {showDifference ? formatSignedCurrency(discrepancy.difference, discrepancy.currency) : '—'}
                  </TableCell>
                  <TableCell className={bodyCell}>
                    <StatusBadge status={discrepancy.status} />
                  </TableCell>
                  <TableCell className={cn(bodyCell, 'text-muted-foreground')}>
                    {formatDate(discrepancy.createdDate)}
                  </TableCell>
                  <TableCell className={cn(bodyCell, 'text-right')}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelect(discrepancy)
                      }}
                      aria-label={`Review ${discrepancy.id}`}
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      {items.length > 0 && filtersActive && (
        <div className="flex items-center justify-between border-t border-border px-5 py-2.5 text-[12px] text-muted-foreground">
          <span>
            Showing {items.length} of {totalCount} discrepancies
          </span>
          <button
            type="button"
            onClick={onClearFilters}
            className="font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            Clear filters
          </button>
        </div>
      )}
    </Card>
  )
}
