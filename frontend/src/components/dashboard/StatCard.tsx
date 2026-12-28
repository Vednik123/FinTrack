import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'

interface StatCardProps {
  label: string
  value: string
  supporting: ReactNode
  icon: LucideIcon
}

export function StatCard({ label, value, supporting, icon: Icon }: StatCardProps) {
  return (
    <Card className="px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12.5px] font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 shrink-0 text-[#98a2b3]" strokeWidth={1.8} aria-hidden="true" />
      </div>
      <p className="mt-2 text-[26px] font-semibold leading-8 tracking-[-0.02em] text-foreground tabular-nums">
        {value}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] leading-5 text-muted-foreground">
        {supporting}
      </div>
    </Card>
  )
}
