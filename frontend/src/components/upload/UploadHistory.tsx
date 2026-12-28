import { useMemo } from 'react'
import { FileUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useWorkspace } from '@/hooks/useWorkspace'
import { cn, formatDateTime, formatNumber } from '@/lib/utils'

export function UploadHistory() {
  const { uploads } = useWorkspace()

  const history = useMemo(
    () =>
      uploads
        .filter((upload) => upload.status !== 'READY')
        .slice()
        .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
        .slice(0, 8),
    [uploads],
  )

  return (
    <Card className="overflow-hidden">
      <div className="px-5 pb-4 pt-4">
        <h3 className="text-[14px] font-semibold leading-5 tracking-[-0.005em] text-foreground">Upload History</h3>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">
          Files imported into the FinTrack workspace, most recent first.
        </p>
      </div>

      {history.length === 0 ? (
        <div className="border-t border-border">
          <EmptyState
            icon={FileUp}
            title="No files uploaded yet"
            description="Upload a bank statement and an internal ledger to start your first reconciliation."
          />
        </div>
      ) : (
        <div className="border-t border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>File name</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Upload date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Records imported</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((upload) => (
                <TableRow key={upload.id}>
                  <TableCell className="font-medium text-foreground">{upload.fileName}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-neutral-ink">
                      <span
                        className={cn('size-1.5 rounded-full', upload.source === 'BANK' ? 'bg-primary' : 'bg-[#9aa7b8]')}
                        aria-hidden="true"
                      />
                      {upload.source === 'BANK' ? 'Bank' : 'Internal'}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(upload.uploadedAt)}</TableCell>
                  <TableCell>
                    <StatusBadge status={upload.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {upload.recordsImported > 0 ? formatNumber(upload.recordsImported) : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  )
}
