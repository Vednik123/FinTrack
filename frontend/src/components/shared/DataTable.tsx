import { flexRender, type Table as TanStackTable } from '@tanstack/react-table'
import type { ReactNode } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/shared/LoadingState'
import { cn } from '@/lib/utils'

interface DataTableProps<TData> {
  table: TanStackTable<TData>
  isLoading?: boolean
  loadingRows?: number
  emptyState?: ReactNode
  onRowClick?: (row: TData) => void
  footer?: ReactNode
  className?: string
}

export function DataTable<TData>({
  table,
  isLoading = false,
  loadingRows = 6,
  emptyState,
  onRowClick,
  footer,
  className,
}: DataTableProps<TData>) {
  const rows = table.getRowModel().rows

  return (
    <>
      <Table className={className}>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        {!isLoading && rows.length > 0 && (
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                className={cn(onRowClick && 'cursor-pointer')}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
      {isLoading && <TableSkeleton rows={loadingRows} />}
      {!isLoading && rows.length === 0 && <div className="border-t border-border/70">{emptyState}</div>}
      {footer}
    </>
  )
}
