import type { ReactNode } from 'react'
import { ToneDot } from '@/components/shared/StatusBadge'
import { cn } from '@/lib/utils'

type StatTone = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

interface SummaryStatProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: StatTone
  className?: string
}

export function SummaryStat({ label, value, hint, tone = 'default', className }: SummaryStatProps) {
  return (
    <div className={cn('min-w-0 px-5 py-3.5', className)}>
      <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        {tone !== 'default' && <ToneDot tone={tone} />}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 text-[20px] font-semibold leading-7 tracking-[-0.01em] text-foreground tabular-nums">
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[12px] text-muted-foreground">{hint}</div>}
    </div>
  )
}
