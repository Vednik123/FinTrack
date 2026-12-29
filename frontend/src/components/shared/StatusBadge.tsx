import { cn } from '@/lib/utils'

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  // Reconciliation results and discrepancy types
  MATCHED: { label: 'Matched', tone: 'success' },
  AMOUNT_MISMATCH: { label: 'Amount mismatch', tone: 'warning' },
  DATE_MISMATCH: { label: 'Date mismatch', tone: 'info' },
  MISSING_IN_BANK: { label: 'Missing in bank', tone: 'danger' },
  MISSING_IN_INTERNAL: { label: 'Missing in internal', tone: 'danger' },
  REVIEW_REQUIRED: { label: 'Review required', tone: 'warning' },
  DUPLICATE: { label: 'Duplicate', tone: 'neutral' },
  PENDING: { label: 'Pending', tone: 'neutral' },
  // Runs, jobs and uploads
  COMPLETED: { label: 'Completed', tone: 'success' },
  PROCESSING: { label: 'Processing', tone: 'info' },
  FAILED: { label: 'Failed', tone: 'danger' },
  QUEUED: { label: 'Queued', tone: 'neutral' },
  READY: { label: 'Ready', tone: 'info' },
  // Discrepancy workflow
  OPEN: { label: 'Open', tone: 'warning' },
  UNDER_REVIEW: { label: 'Under review', tone: 'info' },
  RESOLVED: { label: 'Resolved', tone: 'success' },
}

export const STATUS_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(STATUS_MAP).map(([key, value]) => [key, value.label]),
)

export const STATUS_TONES: Record<string, Tone> = Object.fromEntries(
  Object.entries(STATUS_MAP).map(([key, value]) => [key, value.tone]),
)

const TONE_BADGE: Record<Tone, string> = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  neutral: 'bg-neutral-soft text-neutral-ink',
}

const TONE_DOT: Record<Tone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-primary',
  neutral: 'bg-[#8a94a6]',
}

export function statusLabel(status: string) {
  return STATUS_MAP[status]?.label ?? status.replace(/_/g, ' ').toLowerCase()
}

interface StatusBadgeProps {
  status: string
  label?: string
  className?: string
  showDot?: boolean
}

export function StatusBadge({ status, label, className, showDot = true }: StatusBadgeProps) {
  const tone = STATUS_MAP[status]?.tone ?? 'neutral'
  return (
    <span
      className={cn(
        'inline-flex h-[22px] w-fit items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[11.5px] font-medium leading-none',
        TONE_BADGE[tone],
        className,
      )}
    >
      {showDot && <span className={cn('size-1.5 shrink-0 rounded-full', TONE_DOT[tone])} aria-hidden="true" />}
      {label ?? statusLabel(status)}
    </span>
  )
}

export function ToneDot({ tone = 'neutral', className }: { tone?: Tone; className?: string }) {
  return <span className={cn('inline-block size-1.5 shrink-0 rounded-full', TONE_DOT[tone], className)} aria-hidden="true" />
}
