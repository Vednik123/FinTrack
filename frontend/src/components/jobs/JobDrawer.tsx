import { CircleCheck, CircleDashed, CircleX, LoaderCircle, TriangleAlert } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { DetailDrawer, DetailList, DrawerSection } from '@/components/shared/DetailDrawer'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { JobStep, ProcessingJob } from '@/types'
import { cn, formatDateTime, formatDuration, formatNumber, formatTime } from '@/lib/utils'

const STEP_ICON = {
  done: { icon: CircleCheck, className: 'text-success' },
  active: { icon: LoaderCircle, className: 'animate-spin text-primary' },
  failed: { icon: CircleX, className: 'text-danger' },
  pending: { icon: CircleDashed, className: 'text-faint-foreground' },
} as const

const PROGRESS_INDICATOR: Record<ProcessingJob['status'], string> = {
  QUEUED: 'bg-[#c6ced9]',
  PROCESSING: 'bg-primary',
  COMPLETED: 'bg-success',
  FAILED: 'bg-danger',
}

function StepRow({ step, isLast }: { step: JobStep; isLast: boolean }) {
  const config = STEP_ICON[step.status]
  const Icon = config.icon
  return (
    <li className="flex gap-3">
      <div className="flex flex-col items-center">
        <Icon className={cn('size-4 shrink-0', config.className)} aria-hidden="true" />
        {!isLast && <span className="my-1 w-px flex-1 bg-border" aria-hidden="true" />}
      </div>
      <div className={cn('min-w-0 flex-1', !isLast && 'pb-4')}>
        <p
          className={cn(
            'text-[13px] leading-4',
            step.status === 'pending' ? 'text-muted-foreground' : 'font-medium text-foreground',
          )}
        >
          {step.label}
        </p>
        <p className="mt-1 text-[11.5px] text-muted-foreground">
          {step.timestamp ? formatTime(step.timestamp) : step.status === 'pending' ? 'Waiting' : 'In progress'}
        </p>
      </div>
    </li>
  )
}

interface JobDrawerProps {
  job: ProcessingJob | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function JobDrawer({ job, open, onOpenChange }: JobDrawerProps) {
  if (!job) {
    return (
      <DetailDrawer open={false} onOpenChange={onOpenChange} title="Job details">
        {null}
      </DetailDrawer>
    )
  }

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={job.id}
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <StatusBadge status={job.status} />
          <span>{job.type}</span>
        </span>
      }
    >
      <DrawerSection title="Job overview">
        <DetailList
          items={[
            { label: 'Job ID', value: <span className="font-medium">{job.id}</span> },
            { label: 'Job type', value: job.type },
            { label: 'Source file', value: job.sourceFile },
            {
              label: 'Progress',
              value: (
                <span className="flex items-center gap-2.5">
                  <Progress
                    value={job.progress}
                    className="h-1.5 w-[120px]"
                    indicatorClassName={PROGRESS_INDICATOR[job.status]}
                    aria-label={`${job.id} progress`}
                  />
                  <span className="text-[12.5px] font-medium tabular-nums">{job.progress}%</span>
                </span>
              ),
            },
            { label: 'Started at', value: formatDateTime(job.startedAt) },
            { label: 'Ended at', value: job.completedAt ? formatDateTime(job.completedAt) : '—' },
            { label: 'Duration', value: formatDuration(job.durationSeconds) },
            {
              label: 'Successful records',
              value: (
                <span className="font-medium tabular-nums text-success">
                  {formatNumber(Math.max(0, job.recordsProcessed - job.recordsFailed))}
                </span>
              ),
            },
            {
              label: 'Failed records',
              value: (
                <span className={cn('font-medium tabular-nums', job.recordsFailed > 0 ? 'text-danger' : 'text-foreground')}>
                  {formatNumber(job.recordsFailed)}
                </span>
              ),
            },
          ]}
        />
      </DrawerSection>

      <DrawerSection title="Processing steps">
        <ol>
          {job.steps.map((step, index) => (
            <StepRow key={`${step.label}-${index}`} step={step} isLast={index === job.steps.length - 1} />
          ))}
        </ol>
      </DrawerSection>

      <DrawerSection title="Error details">
        {job.errorDetails ? (
          <div className="flex items-start gap-2.5 rounded-lg border border-danger/15 bg-danger-soft/60 px-3 py-2.5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
            <p className="text-[12.5px] leading-relaxed text-neutral-ink">{job.errorDetails}</p>
          </div>
        ) : job.recordsFailed > 0 ? (
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            {formatNumber(job.recordsFailed)} records were skipped during validation and were not written to the
            ledger. No fatal error stopped the job.
          </p>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">No errors were recorded for this job.</p>
        )}
      </DrawerSection>
    </DetailDrawer>
  )
}
