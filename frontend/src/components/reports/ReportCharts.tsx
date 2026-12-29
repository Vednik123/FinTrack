import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn, formatCompact, formatNumber, formatPercent } from '@/lib/utils'

interface ChartTooltipProps {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: unknown }>
}

interface TrendDatum {
  period: string
  rate: number
  volume: number
}

function TrendTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const datum = payload[0]?.payload as TrendDatum | undefined
  if (!datum) return null
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-[0_8px_24px_rgba(16,24,40,0.12)]">
      <p className="text-[11.5px] font-medium text-muted-foreground">{datum.period} 2026</p>
      <p className="mt-1 text-[12.5px] text-muted-foreground">
        Match rate <span className="font-medium tabular-nums text-foreground">{formatPercent(datum.rate, 1)}</span>
      </p>
      <p className="text-[12.5px] text-muted-foreground">
        Volume <span className="font-medium tabular-nums text-foreground">{formatNumber(datum.volume)}</span>
      </p>
    </div>
  )
}

interface DistributionDatum {
  key: string
  label: string
  value: number
  percent: number
  color: string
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
        <span className="font-medium tabular-nums text-foreground">{formatNumber(datum.value)}</span> records ·{' '}
        {formatPercent(datum.percent, 1)}
      </p>
    </div>
  )
}

interface BreakdownDatum {
  category: string
  count: number
  color: string
}

function BreakdownTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const datum = payload[0]?.payload as BreakdownDatum | undefined
  if (!datum) return null
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-[0_8px_24px_rgba(16,24,40,0.12)]">
      <p className="text-[12px] font-medium text-foreground">{datum.category}</p>
      <p className="mt-1 text-[12.5px] text-muted-foreground">
        <span className="font-medium tabular-nums text-foreground">{formatNumber(datum.count)}</span> discrepancies
      </p>
    </div>
  )
}

export function SuccessTrendChart({
  className,
  data,
}: {
  className?: string
  data: TrendDatum[]
}) {
  return (
    <Card className={cn('min-w-0', className)}>
      <CardHeader className="pb-2">
        <div>
          <CardTitle>Reconciliation Success Trend</CardTitle>
          <CardDescription>Monthly match rate across completed reconciliation runs.</CardDescription>
        </div>
      </CardHeader>
      <div className="h-[244px] w-full px-2 pb-4 pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#E8ECF2" strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="period"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tick={{ fontSize: 11, fill: '#8a94a6' }}
            />
            <YAxis
              width={42}
              domain={[84, 92]}
              ticks={[84, 86, 88, 90, 92]}
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              tickFormatter={(value) => `${value}%`}
              tick={{ fontSize: 11, fill: '#8a94a6' }}
            />
            <Tooltip content={(props) => <TrendTooltip {...props} />} cursor={{ stroke: '#CBD3DF', strokeWidth: 1 }} />
            <Line
              type="monotone"
              dataKey="rate"
              name="Match rate"
              stroke="#315EAB"
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, stroke: '#315EAB', fill: '#ffffff' }}
              activeDot={{ r: 4.5, strokeWidth: 2, stroke: '#ffffff', fill: '#315EAB' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

export function MatchedDistributionChart({
  className,
  matched,
  unmatched,
}: {
  className?: string
  matched: number
  unmatched: number
}) {
  const total = matched + unmatched
  const matchRate = total > 0 ? (matched / total) * 100 : 0
  const matchedVsUnmatched: DistributionDatum[] = [
    { key: 'matched', label: 'Matched', value: matched, percent: total ? matched / total * 100 : 0, color: '#22836A' },
    { key: 'unmatched', label: 'Unmatched', value: unmatched, percent: total ? unmatched / total * 100 : 0, color: '#D08A24' },
  ]

  return (
    <Card className={cn('min-w-0', className)}>
      <CardHeader className="pb-1">
        <div>
          <CardTitle>Matched vs Unmatched</CardTitle>
          <CardDescription>Distribution of {formatNumber(total)} processed records across completed runs.</CardDescription>
        </div>
      </CardHeader>
      <div className="flex flex-1 flex-col px-5 pb-4">
        <div className="relative mx-auto h-[172px] w-full max-w-[230px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip content={(props) => <DistributionTooltip {...props} />} />
              <Pie
                data={matchedVsUnmatched}
                dataKey="value"
                nameKey="label"
                innerRadius={54}
                outerRadius={76}
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                cornerRadius={3}
              >
                {matchedVsUnmatched.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[20px] font-semibold leading-6 tracking-[-0.015em] text-foreground tabular-nums">
              {formatPercent(matchRate, 2)}
            </span>
            <span className="text-[11.5px] text-muted-foreground">overall match rate</span>
          </div>
        </div>
        <ul className="mt-1 divide-y divide-border/70 border-t border-border/70">
          {matchedVsUnmatched.map((entry) => (
            <li key={entry.key} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
              <span className="flex items-center gap-2 text-neutral-ink">
                <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} aria-hidden="true" />
                {entry.label}
              </span>
              <span className="flex items-baseline gap-3">
                <span className="tabular-nums text-muted-foreground">{formatNumber(entry.value)}</span>
                <span className="w-[52px] text-right font-medium tabular-nums text-foreground">
                  {formatPercent(entry.percent, 1)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

export function DiscrepancyBreakdownChart({
  className,
  data,
}: {
  className?: string
  data: BreakdownDatum[]
}) {
  const total = data.reduce((sum, item) => sum + item.count, 0)

  return (
    <Card className={cn('min-w-0', className)}>
      <CardHeader className="pb-1">
        <div>
          <CardTitle>Discrepancy Breakdown</CardTitle>
          <CardDescription>
            {formatNumber(total)} persisted discrepancies across completed reconciliations.
          </CardDescription>
        </div>
      </CardHeader>
      <div className="h-[232px] w-full px-2 pb-4 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 48, left: 8, bottom: 0 }}
            barCategoryGap={14}
          >
            <CartesianGrid stroke="#E8ECF2" strokeDasharray="4 4" horizontal={false} />
            <XAxis
              type="number"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => formatCompact(Number(value))}
              tick={{ fontSize: 11, fill: '#8a94a6' }}
            />
            <YAxis
              type="category"
              dataKey="category"
              width={136}
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              tick={{ fontSize: 12, fill: '#4b5565' }}
            />
            <Tooltip content={(props) => <BreakdownTooltip {...props} />} cursor={{ fill: '#f4f6f9' }} />
            <Bar dataKey="count" barSize={16} radius={[0, 3, 3, 0]}>
              {data.map((entry) => (
                <Cell key={entry.category} fill={entry.color} />
              ))}
              <LabelList
                dataKey="count"
                position="right"
                formatter={(value) => formatNumber(Number(value))}
                style={{ fontSize: 11.5, fill: '#697586', fontWeight: 500 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
