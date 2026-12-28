import { useMemo } from 'react'
import {
  getCoreRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, ListFilter, RotateCcw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable } from '@/components/shared/DataTable'
import { EmptyState } from '@/components/shared/EmptyState'
import { SearchInput } from '@/components/shared/SearchInput'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { TablePagination } from '@/components/shared/TablePagination'
import type { TransactionsState } from '@/hooks/useTransactions'
import type { ReconciliationStatus, Transaction, TransactionSource } from '@/types'
import { cn, formatCurrency, formatDate } from '@/lib/utils'

const STATUS_OPTIONS: Array<{ value: ReconciliationStatus; label: string }> = [
  { value: 'MATCHED', label: 'Matched' },
  { value: 'AMOUNT_MISMATCH', label: 'Amount mismatch' },
  { value: 'DATE_MISMATCH', label: 'Date mismatch' },
  { value: 'MISSING_IN_BANK', label: 'Missing in bank' },
  { value: 'MISSING_IN_INTERNAL', label: 'Missing in internal' },
  { value: 'DUPLICATE', label: 'Duplicate' },
  { value: 'PENDING', label: 'Pending' },
]

function SortableHeader<TValue>({
  column,
  label,
  align = 'left',
}: {
  column: Column<Transaction, TValue>
  label: string
  align?: 'left' | 'right'
}) {
  const sorted = column.getIsSorted()
  return (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      className={cn(
        'group inline-flex w-full items-center gap-1 text-[12px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30',
        align === 'right' && 'justify-end',
      )}
      aria-label={`Sort by ${label}${sorted ? `, currently ${sorted}` : ''}`}
    >
      {label}
      {sorted === 'asc' ? (
        <ArrowUp className="size-3 shrink-0 text-foreground" aria-hidden="true" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="size-3 shrink-0 text-foreground" aria-hidden="true" />
      ) : (
        <ArrowUpDown className="size-3 shrink-0 opacity-45 transition-opacity group-hover:opacity-90" aria-hidden="true" />
      )}
    </button>
  )
}

function SourceTag({ source }: { source: TransactionSource }) {
  return (
    <span className="inline-flex h-[22px] items-center gap-1.5 rounded-md border border-border bg-card px-2 text-[11.5px] font-medium text-neutral-ink">
      <span
        className={cn('size-1.5 rounded-full', source === 'BANK' ? 'bg-primary' : 'bg-[#9aa7b8]')}
        aria-hidden="true"
      />
      {source === 'BANK' ? 'Bank' : 'Internal'}
    </span>
  )
}

interface TransactionTableProps {
  state: TransactionsState
  onSelect: (transaction: Transaction) => void
}

export function TransactionTable({ state, onSelect }: TransactionTableProps) {
  const {
    filters,
    updateFilters,
    resetFilters,
    activeFilterCount,
    sorting,
    setSorting,
    pagination,
    setPagination,
    rows,
    filteredCount,
    isLoading,
    error,
    reload,
  } = state

  const columns = useMemo<ColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Transaction ID',
        cell: ({ row }) => <span className="font-medium text-foreground">{row.original.id}</span>,
      },
      {
        accessorKey: 'accountId',
        header: 'Account ID',
        cell: ({ row }) => <span className="text-neutral-ink">{row.original.accountId}</span>,
      },
      {
        accessorKey: 'source',
        header: 'Source',
        cell: ({ row }) => <SourceTag source={row.original.source} />,
      },
      {
        accessorKey: 'amount',
        header: ({ column }) => <SortableHeader column={column} label="Amount" align="right" />,
        cell: ({ row }) => (
          <span className="block text-right font-medium tabular-nums text-foreground">
            {formatCurrency(row.original.amount, row.original.currency)}
          </span>
        ),
      },
      {
        accessorKey: 'currency',
        header: 'Currency',
        cell: ({ row }) => <span className="text-[12.5px] text-muted-foreground">{row.original.currency}</span>,
      },
      {
        accessorKey: 'date',
        header: ({ column }) => <SortableHeader column={column} label="Transaction Date" />,
        cell: ({ row }) => <span className="tabular-nums text-neutral-ink">{formatDate(row.original.date)}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Reconciliation Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: () => <span className="block text-right">Actions</span>,
        cell: ({ row }) => (
          <div className="text-right">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
              onClick={(event) => {
                event.stopPropagation()
                onSelect(row.original)
              }}
              aria-label={`View details for ${row.original.id}`}
            >
              View
            </Button>
          </div>
        ),
      },
    ],
    [onSelect],
  )

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    manualSorting: true,
    manualPagination: true,
    rowCount: filteredCount,
    getCoreRowModel: getCoreRowModel(),
  })

  const pageCount = Math.max(1, Math.ceil(filteredCount / pagination.pageSize))

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
        <SearchInput
          value={filters.search}
          onChange={(value) => updateFilters({ search: value })}
          placeholder="Search ID or account"
          ariaLabel="Search transactions by transaction ID or account ID"
          className="w-full sm:w-[264px]"
        />
        <Select
          value={filters.source}
          onValueChange={(value) => updateFilters({ source: value as 'ALL' | TransactionSource })}
        >
          <SelectTrigger className="w-[136px]" aria-label="Filter by source">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All sources</SelectItem>
            <SelectItem value="BANK">Bank</SelectItem>
            <SelectItem value="INTERNAL">Internal</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.status}
          onValueChange={(value) => updateFilters({ status: value as 'ALL' | ReconciliationStatus })}
        >
          <SelectTrigger className="w-[178px]" aria-label="Filter by reconciliation status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.dateRange}
          onValueChange={(value) => updateFilters({ dateRange: value as TransactionsState['filters']['dateRange'] })}
        >
          <SelectTrigger className="w-[148px]" aria-label="Filter by date range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All dates</SelectItem>
            <SelectItem value="7D">Last 7 days</SelectItem>
            <SelectItem value="30D">Last 30 days</SelectItem>
            <SelectItem value="90D">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
        {activeFilterCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="ml-auto text-muted-foreground"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Clear filters
            <span className="ml-0.5 rounded bg-secondary px-1.5 py-0.5 text-[11px] font-semibold leading-none text-neutral-ink">
              {activeFilterCount}
            </span>
          </Button>
        )}
      </div>

      {error ? (
        <EmptyState
          icon={TriangleAlert}
          title="Transactions could not be loaded"
          description={error}
          action={
            <Button type="button" variant="outline" size="sm" onClick={reload}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Try again
            </Button>
          }
        />
      ) : (
        <>
          <DataTable
            table={table}
            isLoading={isLoading}
            loadingRows={8}
            onRowClick={onSelect}
            emptyState={
              <EmptyState
                icon={ListFilter}
                title="No transactions match your filters"
                description={
                  activeFilterCount > 0
                    ? 'Try a different search term, widen the date range, or clear the active filters.'
                    : 'Imported transactions will appear here after a CSV upload completes.'
                }
                action={
                  activeFilterCount > 0 ? (
                    <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            }
          />
          <TablePagination
            pageIndex={pagination.pageIndex}
            pageCount={pageCount}
            pageSize={pagination.pageSize}
            total={filteredCount}
            onPageChange={(pageIndex) => setPagination((previous) => ({ ...previous, pageIndex }))}
            onPageSizeChange={(pageSize) => setPagination((previous) => ({ ...previous, pageSize, pageIndex: 0 }))}
            itemLabel="transactions"
          />
        </>
      )}
    </Card>
  )
}
