import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon && (
        <div className="mb-3 flex size-9 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </div>
      )}
      <p className="text-[13.5px] font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[12.5px] text-muted-foreground text-pretty">{description}</p>}
      {action && <div className="mt-4 flex items-center gap-2">{action}</div>}
    </div>
  )
}
