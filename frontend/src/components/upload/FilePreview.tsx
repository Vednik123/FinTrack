import { FileSpreadsheet, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { SelectedUploadFile } from '@/components/upload/types'
import { formatFileSize, formatNumber } from '@/lib/utils'

interface FilePreviewProps {
  file: SelectedUploadFile
  onReplace: () => void
  onRemove: () => void
}

export function FilePreview({ file, onReplace, onRemove }: FilePreviewProps) {
  const isInvalid = Boolean(file.error)

  return (
    <div className="rounded-xl border border-border bg-[#fbfcfd] px-4 py-3.5">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-[#5b6b82]">
          <FileSpreadsheet className="size-[18px]" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-foreground" title={file.fileName}>
            {file.fileName}
          </p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            {formatFileSize(file.size)}
            {!isInvalid && (
              <>
                {' · '}
                {formatNumber(file.recordCount)} candidate {file.recordCount === 1 ? 'record' : 'records'}
                {file.skipped > 0 ? ` · ${formatNumber(file.skipped)} rows need review` : ''}
              </>
            )}
          </p>
        </div>
        <StatusBadge
          status={isInvalid ? 'FAILED' : 'READY'}
          label={isInvalid ? 'Invalid file' : 'Ready'}
          className="mt-0.5"
        />
      </div>

      {file.error && (
        <p className="mt-2.5 rounded-lg border border-danger/15 bg-danger-soft/70 px-2.5 py-2 text-[12.5px] leading-relaxed text-danger">
          {file.error}
        </p>
      )}

      <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-border/70 pt-2.5">
        <Button type="button" variant="ghost" size="xs" onClick={onRemove} className="text-muted-foreground hover:text-danger">
          <Trash2 className="size-3.5" aria-hidden="true" />
          Remove
        </Button>
        <Button type="button" variant="outline" size="xs" onClick={onReplace}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Replace file
        </Button>
      </div>
    </div>
  )
}
