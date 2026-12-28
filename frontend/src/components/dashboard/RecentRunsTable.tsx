import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { RunDetailsDrawer } from '@/components/dashboard/RunDetailsDrawer'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { ReconciliationRun } from '@/types'
import { formatDateTime, formatNumber } from '@/lib/utils'

export function RecentRunsTable() {
  const { runs } = useWorkspace()
  const [selectedRun, setSelectedRun] = useState<ReconciliationRun | null>(null)

  const recentRuns = useMemo(() => runs.slice(0, 5), [runs])

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-4">
          <div>
            <h3 className="text-[14px] font-semibold leading-5 tracking-[-0.005em] text-foreground">
              Recent Reconciliation Runs
            </h3>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              Latest comparisons between bank statements and internal records.
            </p>
          </div>
          <Link
            to="/reconciliation"
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            View all
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="overflow-hidden border-t border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Run ID</TableHead>
                <TableHead>Source Files</TableHead>
                <TableHead className="text-right">Total Records</TableHead>
                <TableHead className="text-right">Matched</TableHead>
                <TableHead className="text-right">Discrepancies</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentRuns.map((run) => (
                <TableRow key={run.id} onClick={() => setSelectedRun(run)} className="cursor-pointer">
                  <TableCell className="font-medium text-foreground">{run.id}</TableCell>
                  <TableCell>
                    <div className="flex flex-col leading-[1.35]">
                      <span className="text-[13px] text-foreground">{run.bankFile}</span>
                      <span className="text-[12px] text-muted-foreground">{run.internalFile}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(run.totalRecords)}</TableCell>
                  <TableCell className="text-right tabular-nums text-success">{formatNumber(run.matched)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    <span className={run.discrepancies > 0 ? 'text-warning' : 'text-muted-foreground'}>
                      {formatNumber(run.discrepancies)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={run.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(run.date)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                      onClick={(event) => {
                        event.stopPropagation()
                        setSelectedRun(run)
                      }}
                      aria-label={`View details for ${run.id}`}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <RunDetailsDrawer
        run={selectedRun}
        onOpenChange={(open) => {
          if (!open) setSelectedRun(null)
        }}
      />
    </>
  )
}
