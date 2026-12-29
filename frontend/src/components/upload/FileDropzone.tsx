import { useRef, useState, type DragEvent } from 'react'
import { BookOpen, FileSpreadsheet, Landmark, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FilePreview } from '@/components/upload/FilePreview'
import type { SelectedUploadFile } from '@/components/upload/types'
import type { TransactionSource } from '@/types'
import { cn } from '@/lib/utils'

const PANEL_META: Record<TransactionSource, { icon: LucideIcon; title: string; description: string }> = {
  BANK: {
    icon: Landmark,
    title: 'Bank Statement',
    description: 'Upload your bank transaction CSV.',
  },
  INTERNAL: {
    icon: BookOpen,
    title: 'Internal Records',
    description: 'Upload your internal transaction CSV.',
  },
}

interface FileDropzoneProps {
  source: TransactionSource
  file: SelectedUploadFile | null
  onSelectFile: (file: File) => void
  onRemove: () => void
  disabled?: boolean
}

export function FileDropzone({ source, file, onSelectFile, onRemove, disabled = false }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const meta = PANEL_META[source]
  const Icon = meta.icon

  const openPicker = () => {
    if (!disabled) inputRef.current?.click()
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (disabled) return
    const dropped = event.dataTransfer.files?.[0]
    if (dropped) onSelectFile(dropped)
  }

  return (
    <Card className="min-w-0">
      <div className="flex items-start justify-between gap-3 px-5 pb-4 pt-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-[#fbfcfd] text-primary">
            <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-[14px] font-semibold leading-5 tracking-[-0.005em] text-foreground">{meta.title}</h3>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">{meta.description}</p>
          </div>
        </div>
        <span className="mt-0.5 hidden text-[11.5px] font-medium uppercase tracking-[0.06em] text-faint-foreground sm:block">
          {source === 'BANK' ? 'Source · Bank' : 'Source · Internal'}
        </span>
      </div>

      <div className="px-5 pb-5">
        <input
          ref={inputRef}
          id={`${source.toLowerCase()}-file-input`}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const selected = event.target.files?.[0]
            if (selected) onSelectFile(selected)
            event.target.value = ''
          }}
        />

        {file ? (
          <FilePreview file={file} onReplace={openPicker} onRemove={onRemove} />
        ) : (
          <div
            onDragOver={(event) => {
              event.preventDefault()
              if (!disabled) setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={openPicker}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors',
              dragging
                ? 'border-primary bg-primary-soft/60'
                : 'border-border-strong bg-[#fbfcfd] hover:border-[#b6c2d3] hover:bg-[#f8fafc]',
              disabled && 'pointer-events-none opacity-60',
            )}
          >
            <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-[#5b6b82]">
              <FileSpreadsheet className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="mt-3 text-[13px] text-neutral-ink">
              Drag and drop your CSV here, or browse files
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={(event) => {
                event.stopPropagation()
                openPicker()
              }}
            >
              Browse files
            </Button>
            <p className="mt-3 text-[12px] text-muted-foreground">Supported format: CSV · Maximum file size: 25 MiB</p>
          </div>
        )}
      </div>
    </Card>
  )
}
