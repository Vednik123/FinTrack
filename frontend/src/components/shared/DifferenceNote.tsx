import { CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { explainDifference, type ExplainInput, type ExplanationTone } from '@/lib/explain'
import { cn } from '@/lib/utils'

const BOX_CLASS: Record<ExplanationTone, string> = {
  success: 'border-success/20 bg-success-soft/60',
  warning: 'border-warning/20 bg-warning-soft/70',
  info: 'border-primary/15 bg-info-soft/60',
  danger: 'border-danger/15 bg-danger-soft/60',
  neutral: 'border-border bg-muted',
}

const ICON_CLASS: Record<ExplanationTone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  info: 'text-primary',
  danger: 'text-danger',
  neutral: 'text-muted-foreground',
}

export function DifferenceNote({ input, className }: { input: ExplainInput; className?: string }) {
  const { tone, text } = explainDifference(input)
  const Icon = tone === 'success' ? CircleCheck : tone === 'neutral' ? Info : tone === 'info' ? Info : TriangleAlert

  return (
    <div className={cn('flex items-start gap-2.5 rounded-lg border px-3 py-2.5', BOX_CLASS[tone], className)}>
      <Icon className={cn('mt-0.5 size-4 shrink-0', ICON_CLASS[tone])} aria-hidden="true" />
      <p className="text-[12.5px] leading-relaxed text-neutral-ink">{text}</p>
    </div>
  )
}
