import { CircleCheck, LoaderCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export const PROCESSING_STAGES = [
  { percent: 24, label: 'Parsing CSV files' },
  { percent: 52, label: 'Validating records' },
  { percent: 79, label: 'Matching transactions' },
  { percent: 100, label: 'Finalising results' },
]

interface ProcessingProgressProps {
  open: boolean
  percent: number
  bankFile: string
  internalFile: string
}

export function ProcessingProgress({ open, percent, bankFile, internalFile }: ProcessingProgressProps) {
  return (
    <Dialog open={open}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[460px]"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Running reconciliation</DialogTitle>
          <DialogDescription>
            Comparing <span className="font-medium text-foreground">{bankFile}</span> against{' '}
            <span className="font-medium text-foreground">{internalFile}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium tabular-nums text-foreground">{percent}%</span>
          </div>
          <Progress value={percent} className="mt-2 h-2" aria-label="Reconciliation progress" />

          <ol className="mt-4 space-y-2.5">
            {PROCESSING_STAGES.map((stage) => {
              const complete = percent >= stage.percent && percent > 0
              const active = !complete && PROCESSING_STAGES.find((candidate) => percent < candidate.percent) === stage
              return (
                <li key={stage.label} className="flex items-center gap-2.5 text-[13px]">
                  {complete ? (
                    <CircleCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
                  ) : active ? (
                    <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
                  ) : (
                    <span className="size-4 shrink-0 rounded-full border border-border-strong" aria-hidden="true" />
                  )}
                  <span className={cn(complete || active ? 'text-foreground' : 'text-muted-foreground')}>
                    {stage.label}
                  </span>
                  {complete && <span className="ml-auto text-[11.5px] text-muted-foreground">Done</span>}
                </li>
              )
            })}
          </ol>

          <p className="mt-4 rounded-lg border border-border bg-[#fbfcfd] px-3 py-2 text-[12px] text-muted-foreground">
            Files stay in your browser. Results are generated locally and can be connected to the Quarkus API later.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
