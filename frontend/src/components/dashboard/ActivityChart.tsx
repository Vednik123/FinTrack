import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useWorkspace } from '@/hooks/useWorkspace'
import { cn, formatCompact, formatDate, formatDateShort, formatNumber } from '@/lib/utils'

const RANGES = [
  { value: 7, label: '7D' },
  { value: 14, label: '14D' },
  { value: 30, label: '30D' },
] as const

type RangeValue = (typeof RANGES)[number]['value']

interface ActivityDatum {
  date: string
  bank: number
  internal: number
  total: number
}

interface ChartTooltipProps {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: unknown }>
}

function ActivityTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const datum = payload[0]?.payload as ActivityDatum | undefined
  if (!datum) return null

  return (
    <div className="min-w-[176px] rounded-lg border border-border bg-card px-3 py-2.5 shadow-[0_8px_24px_rgba(16,24,40,0.12)]">
      <p className="text-[11.5px] font-medium text-muted-foreground">{formatDate(datum.date)}</p>
      <div className="mt-2 space-y-1.5 text-[12.5px]">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-[#315EAB]" aria-hidden="true" />
            Bank
          </span>
          <span className="font-medium tabular-nums text-foreground">{formatNumber(datum.bank)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-[#9AA7B8]" aria-hidden="true" />
            Internal
          </span>
          <span className="font-medium tabular-nums text-foreground">{formatNumber(datum.internal)}</span>
        </div>
      </div>
    </div>
  )
}

export function ActivityChart({ className }: { className?: string }) {
  const { activity } = useWorkspace()
  const [range, setRange] = useState<RangeValue>(30)

  const chartData = useMemo(
    () =>
      activity.slice(-range).map((point) => ({
        date: point.date,
        bank: point.bank,
        internal: point.internal,
        total: point.bank + point.internal,
        label: formatDateShort(point.date),
      })),
    [activity, range],
  )

  return (
    <Card className={cn('min-w-0', className)}>
      <CardHeader className="pb-2">
        <div>
          <CardTitle>Transaction Activity</CardTitle>
          <CardDescription>Daily volume processed across bank and internal sources.</CardDescription>
          <div className="mt-2.5 flex items-center gap-4 text-[12px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[2px] w-3.5 rounded-full bg-[#315EAB]" aria-hidden="true" />
              Bank
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[2px] w-3.5 rounded-full bg-[#9AA7B8]" aria-hidden="true" />
              Internal
            </span>
          </div>
        </div>
        <div className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Activity date range">
          {RANGES.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRange(option.value)}
              aria-pressed={range === option.value}
              className={cn(
                'h-6 rounded-md px-2 text-[11.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/30',
                range === option.value
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <div className="h-[256px] w-full px-2 pb-3 pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="fillBank" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#315EAB" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#315EAB" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="fillInternal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9AA7B8" stopOpacity={0.1} />
                <stop offset="100%" stopColor="#9AA7B8" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#E8ECF2" strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={16}
              interval={range === 30 ? 4 : range === 14 ? 1 : 0}
              tick={{ fontSize: 11, fill: '#8a94a6' }}
            />
            <YAxis
              width={44}
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              tickFormatter={(value) => formatCompact(Number(value))}
              tick={{ fontSize: 11, fill: '#8a94a6' }}
            />
            <Tooltip content={(props) => <ActivityTooltip {...props} />} cursor={{ stroke: '#CBD3DF', strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="internal"
              name="Internal"
              stroke="#9AA7B8"
              strokeWidth={2}
              fill="url(#fillInternal)"
              dot={false}
              activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#ffffff', fill: '#9AA7B8' }}
            />
            <Area
              type="monotone"
              dataKey="bank"
              name="Bank"
              stroke="#315EAB"
              strokeWidth={2}
              fill="url(#fillBank)"
              dot={false}
              activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#ffffff', fill: '#315EAB' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
