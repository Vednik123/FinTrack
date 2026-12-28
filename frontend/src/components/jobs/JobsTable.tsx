import { useMemo, useState } from 'react'
import { ListFilter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { JobStatus, ProcessingJob } from '@/types'
import { cn, formatDateShort, formatDuration, formatNumber, formatTime } from '@/lib/utils'

const headCell = 'px-2.5 first:pl-4 last:pr-4 whitespace-normal align-bottom leading-4'
const bodyCell = 'px-2.5 first:pl-4 last:pr-4'

const STATUS_TABS: Array<{ value: 'ALL' | JobStatus; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'QUEUED', label: 'Queued' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FAILED', label: 'Failed' },
]

const PROGRESS_INDICATOR: Record<JobStatus, string> = {
  QUEUED: 'bg-[#c6ced9]',
  PROCESSING: 'bg-primary',
  COMPLETED: 'bg-success',
  FAILED: 'bg-danger',
}

interface JobsTableProps {
  onSelect: (job: ProcessingJob) => void
}

export function JobsTable({ onSelect }: JobsTableProps) {
  const { jobs } = useWorkspace()
  const [statusFilter, setStatusFilter] = useState<'ALL' | JobStatus>('ALL')

  const counts = useMemo(() => {
    const result: Record<'ALL' | JobStatus, number> = {
      ALL: jobs.length,
      QUEUED: 0,
      PROCESSING: 0,
      COMPLETED: 0,
      FAILED: 0,
    }
    for (const job of jobs) result[job.status] += 1
    return result
  }, [jobs])

  const sorted = useMemo(
    () => jobs.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    [jobs],
  )

  const filtered = useMemo(
    () => (statusFilter === 'ALL' ? sorted : sorted.filter((job) => job.status === statusFilter)),
    [sorted, statusFilter],
  )

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'ALL' | JobStatus)}>
          <TabsList aria-label="Filter jobs by status">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                <span className="text-[11px] font-normal tabular-nums text-faint-foreground">{counts[tab.value]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <p className="text-[12px] text-muted-foreground">
          {counts.PROCESSING} jobs currently processing
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListFilter}
          title="No jobs in this state"
          description="Choose another status tab to see queued, processing, completed or failed jobs."
          action={
            <Button type="button" variant="outline" size="sm" onClick={() => setStatusFilter('ALL')}>
              Show all jobs
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={headCell}>Job ID</TableHead>
              <TableHead className={headCell}>Job Type</TableHead>
              <TableHead className={headCell}>Source File</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Records Processed</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Records Failed</TableHead>
              <TableHead className={headCell}>Progress</TableHead>
              <TableHead className={headCell}>Status</TableHead>
              <TableHead className={headCell}>Started At</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Duration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((job) => (
              <TableRow key={job.id} onClick={() => onSelect(job)} className="cursor-pointer">
                <TableCell className={cn(bodyCell, 'font-medium text-foreground')}>{job.id}</TableCell>
                <TableCell className={cn(bodyCell, 'text-neutral-ink')}>{job.type}</TableCell>
                <TableCell className={cn(bodyCell, 'text-neutral-ink')}>{job.sourceFile}</TableCell>
                <TableCell className={cn(bodyCell, 'text-right tabular-nums')}>
                  {formatNumber(job.recordsProcessed)}
                  {job.totalRecords > 0 && job.status !== 'COMPLETED' && (
                    <span className="text-muted-foreground"> / {formatNumber(job.totalRecords)}</span>
                  )}
                </TableCell>
                <TableCell className={cn(bodyCell, 'text-right tabular-nums')}>
                  <span className={job.recordsFailed > 0 ? 'font-medium text-danger' : 'text-muted-foreground'}>
                    {formatNumber(job.recordsFailed)}
                  </span>
                </TableCell>
                <TableCell className={bodyCell}>
                  <div className="flex items-center gap-2">
                    <Progress
                      value={job.progress}
                      className="h-1.5 w-[64px]"
                      indicatorClassName={PROGRESS_INDICATOR[job.status]}
                      aria-label={`${job.id} progress`}
                    />
                    <span className="w-8 text-[11.5px] tabular-nums text-muted-foreground">{job.progress}%</span>
                  </div>
                </TableCell>
                <TableCell className={bodyCell}>
                  <StatusBadge status={job.status} />
                </TableCell>
                <TableCell className={cn(bodyCell, 'text-muted-foreground')}>
                  {formatDateShort(job.startedAt)}, {formatTime(job.startedAt)}
                </TableCell>
                <TableCell className={cn(bodyCell, 'text-right tabular-nums text-muted-foreground')}>
                  {formatDuration(job.durationSeconds)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
