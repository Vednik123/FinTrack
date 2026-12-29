import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useWorkspace } from '@/hooks/useWorkspace'
import { cn, formatNumber, formatPercent } from '@/lib/utils'

interface DistributionDatum {
  key: string
  label: string
  value: number
  percent: number
  color: string
}

interface ChartTooltipProps {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: unknown }>
}

function DistributionTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const datum = payload[0]?.payload as DistributionDatum | undefined
  if (!datum) return null

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-[0_8px_24px_rgba(16,24,40,0.12)]">
      <p className="flex items-center gap-1.5 text-[12px] font-medium text-foreground">
        <span className="size-1.5 rounded-full" style={{ backgroundColor: datum.color }} aria-hidden="true" />
        {datum.label}
      </p>
      <p className="mt-1 text-[12.5px] text-muted-foreground">
        <span className="font-medium tabular-nums text-foreground">{formatNumber(datum.value)}</span> results ·{' '}
        {formatPercent(datum.percent)}
      </p>
    </div>
  )
}

export function ReconciliationChart({ className }: { className?: string }) {
  const { resultCounts } = useWorkspace()
  const matched = resultCounts.MATCHED ?? 0
  const mismatches = (resultCounts.AMOUNT_MISMATCH ?? 0) + (resultCounts.DATE_MISMATCH ?? 0)
  const missing = (resultCounts.MISSING_IN_BANK ?? 0) + (resultCounts.MISSING_IN_INTERNAL ?? 0)
  const reviewRequired = resultCounts.REVIEW_REQUIRED ?? 0
  const duplicates = resultCounts.DUPLICATE ?? 0
  const total = matched + mismatches + missing + reviewRequired + duplicates
  const reconciliationDistribution = [
    { key: 'matched', label: 'Matched', value: matched, color: '#22836A' },
    { key: 'mismatches', label: 'Mismatches', value: mismatches, color: '#D08A24' },
    { key: 'missing', label: 'Missing entries', value: missing, color: '#D35D5B' },
    { key: 'review', label: 'Review required', value: reviewRequired, color: '#9B651B' },
    { key: 'duplicates', label: 'Duplicates', value: duplicates, color: '#7B6AC8' },
  ].map((item) => ({
    ...item,
    percent: total ? (item.value / total) * 100 : 0,
  }))
  const matchRate = total ? (matched / total) * 100 : 0

  return (
    <Card className={cn('min-w-0', className)}>
      <CardHeader className="pb-1">
        <div>
          <CardTitle>Reconciliation Summary</CardTitle>
          <CardDescription>{formatNumber(total)} persisted result rows.</CardDescription>
        </div>
      </CardHeader>

      <div className="flex flex-1 flex-col px-5 pb-4">
        <div className="relative mx-auto h-[184px] w-full max-w-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip content={(props) => <DistributionTooltip {...props} />} />
              <Pie
                data={reconciliationDistribution}
                dataKey="value"
                nameKey="label"
                innerRadius={58}
                outerRadius={80}
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                cornerRadius={3}
              >
                {reconciliationDistribution.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[21px] font-semibold leading-7 tracking-[-0.015em] text-foreground tabular-nums">
              {formatPercent(matchRate)}
            </span>
            <span className="text-[11.5px] text-muted-foreground">match rate</span>
          </div>
        </div>

        <ul className="mt-2 divide-y divide-border/70 border-t border-border/70">
          {reconciliationDistribution.map((entry) => (
            <li key={entry.key} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
              <span className="flex items-center gap-2 text-neutral-ink">
                <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} aria-hidden="true" />
                {entry.label}
              </span>
              <span className="flex items-baseline gap-3">
                <span className="tabular-nums text-muted-foreground">{formatNumber(entry.value)}</span>
                <span className="w-[52px] text-right font-medium tabular-nums text-foreground">
                  {formatPercent(entry.percent)}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <Link
          to="/discrepancies"
          className="mt-auto inline-flex items-center gap-1 self-start pt-3 text-[12.5px] font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          Review open discrepancies
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  )
}
