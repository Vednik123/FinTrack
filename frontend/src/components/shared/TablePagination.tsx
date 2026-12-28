import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn, formatNumber } from '@/lib/utils'

interface TablePaginationProps {
  pageIndex: number
  pageCount: number
  pageSize: number
  total: number
  onPageChange: (pageIndex: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
  className?: string
  itemLabel?: string
}

export function TablePagination({
  pageIndex,
  pageCount,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  className,
  itemLabel = 'records',
}: TablePaginationProps) {
  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(total, (pageIndex + 1) * pageSize)
  const safePageCount = Math.max(1, pageCount)

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-3 text-[12.5px] text-muted-foreground',
        className,
      )}
    >
      <p>
        Showing <span className="font-medium tabular-nums text-foreground">{formatNumber(from)}</span>–
        <span className="font-medium tabular-nums text-foreground">{formatNumber(to)}</span> of{' '}
        <span className="font-medium tabular-nums text-foreground">{formatNumber(total)}</span> {itemLabel}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap">Rows per page</span>
            <Select value={String(pageSize)} onValueChange={(value) => onPageSizeChange(Number(value))}>
              <SelectTrigger size="sm" className="h-7 w-[70px] px-2 text-[12.5px]" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <span className="whitespace-nowrap">
          Page <span className="font-medium tabular-nums text-foreground">{pageIndex + 1}</span> of{' '}
          <span className="tabular-nums">{safePageCount}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-7"
            onClick={() => onPageChange(Math.max(0, pageIndex - 1))}
            disabled={pageIndex <= 0}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-7"
            onClick={() => onPageChange(Math.min(safePageCount - 1, pageIndex + 1))}
            disabled={pageIndex >= safePageCount - 1}
            aria-label="Next page"
          >
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
