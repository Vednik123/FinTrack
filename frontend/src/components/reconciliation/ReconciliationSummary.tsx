import { ToneDot } from '@/components/shared/StatusBadge'
import type { ReconciliationSummary as SummaryData } from '@/lib/reconcile'
import { formatNumber } from '@/lib/utils'
import type { ReactNode } from 'react'

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

function SummaryCell({ label, value, tone }: { label: string; value: ReactNode; tone?: Tone }) {
  return (
    <div className="bg-card px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        {tone && <ToneDot tone={tone} />}
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1 text-[19px] font-semibold leading-7 tracking-[-0.01em] text-foreground tabular-nums">
        {value}
      </p>
    </div>
  )
}

export function ReconciliationSummary({ summary }: { summary: SummaryData }) {
  return (
    <section aria-label="Reconciliation summary">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:grid-cols-4 xl:grid-cols-9">
        <SummaryCell label="Total bank records" value={formatNumber(summary.totalBank)} />
        <SummaryCell label="Total internal records" value={formatNumber(summary.totalInternal)} />
        <SummaryCell label="Matched" value={formatNumber(summary.matched)} tone="success" />
        <SummaryCell label="Amount mismatch" value={formatNumber(summary.amountMismatch)} tone="warning" />
        <SummaryCell label="Date mismatch" value={formatNumber(summary.dateMismatch)} tone="info" />
        <SummaryCell label="Review required" value={formatNumber(summary.reviewRequired)} tone="warning" />
        <SummaryCell label="Missing in bank" value={formatNumber(summary.missingInBank)} tone="danger" />
        <SummaryCell label="Missing in internal" value={formatNumber(summary.missingInInternal)} tone="danger" />
        <SummaryCell label="Duplicates" value={formatNumber(summary.duplicates)} tone="neutral" />
      </div>
    </section>
  )
}
