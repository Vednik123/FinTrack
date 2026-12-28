import { LoaderCircle } from 'lucide-react'
import { Skeleton } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

const COLUMN_WIDTHS = ['w-20', 'w-28', 'w-16', 'w-24', 'w-20', 'w-24']

export function TableSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('divide-y divide-border/70', className)}>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex h-[46px] items-center gap-6 px-5">
          {COLUMN_WIDTHS.map((width, columnIndex) => (
            <Skeleton key={columnIndex} className={cn('h-3 rounded', width, columnIndex > 3 && 'hidden lg:block')} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function InlineLoader({ label, className }: { label?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-[12.5px] text-muted-foreground', className)} role="status">
      <LoaderCircle className="size-3.5 animate-spin text-primary" />
      {label}
    </span>
  )
}
