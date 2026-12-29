import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Check, ExternalLink, Landmark, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DetailDrawer, DetailList, DrawerSection } from '@/components/shared/DetailDrawer'
import { DifferenceNote } from '@/components/shared/DifferenceNote'
import { StatusBadge, ToneDot, STATUS_TONES, statusLabel } from '@/components/shared/StatusBadge'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { Discrepancy, DiscrepancyStatus } from '@/types'
import { cn, formatCurrency, formatDate, formatDateTime, formatSignedCurrency } from '@/lib/utils'

function LinkedRecord({
  title,
  icon: Icon,
  present,
  emptyLabel,
  fields,
}: {
  title: string
  icon: LucideIcon
  present: boolean
  emptyLabel: string
  fields: Array<{ label: string; value: ReactNode }>
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-lg border',
        present ? 'border-border bg-card' : 'border-dashed border-border-strong bg-[#fbfcfd]',
      )}
    >
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="text-[12.5px] font-medium text-foreground">{title}</span>
      </div>
      {present ? (
        <dl className="space-y-2 p-3 text-[12.5px]">
          {fields.map((field) => (
            <div key={field.label} className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">{field.label}</dt>
              <dd className="text-right font-medium text-foreground">{field.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="px-3 py-5 text-center text-[12.5px] text-muted-foreground">{emptyLabel}</p>
      )}
    </div>
  )
}

interface DiscrepancyDrawerProps {
  discrepancy: Discrepancy | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DiscrepancyDrawer({ discrepancy, open, onOpenChange }: DiscrepancyDrawerProps) {
  const navigate = useNavigate()
  const { updateDiscrepancy } = useWorkspace()
  const [note, setNote] = useState('')
  const [statusDraft, setStatusDraft] = useState<DiscrepancyStatus>('OPEN')

  useEffect(() => {
    if (!discrepancy) return
    setNote(discrepancy.resolutionNote ?? '')
    setStatusDraft(discrepancy.status)
  }, [discrepancy?.id, discrepancy?.status, discrepancy?.resolutionNote])

  if (!discrepancy) {
    return (
      <DetailDrawer open={false} onOpenChange={onOpenChange} title="Discrepancy">
        {null}
      </DetailDrawer>
    )
  }

  const hasBank = discrepancy.bankTransactionId !== null || discrepancy.bankAmount !== null
  const hasInternal = discrepancy.internalReferenceId !== null || discrepancy.internalAmount !== null
  const isResolved = discrepancy.status === 'RESOLVED'
  const showDifference = discrepancy.difference !== 0
  const savedNote = discrepancy.resolutionNote ?? ''
  const dirty = statusDraft !== discrepancy.status || note.trim() !== savedNote

  const handleSave = async () => {
    const trimmed = note.trim()
    const resolutionNote =
      statusDraft === 'RESOLVED' && !trimmed
        ? savedNote || 'Marked as resolved after review.'
        : trimmed
    try {
      await updateDiscrepancy(discrepancy.id, { status: statusDraft, resolutionNote })
      setNote(resolutionNote)
      toast.success('Discrepancy updated', {
        description: `${discrepancy.id} is now ${statusLabel(statusDraft).toLowerCase()}.`,
      })
    } catch (error) {
      toast.error('Could not update discrepancy', {
        description: error instanceof Error ? error.message : 'Please try again.',
      })
    }
  }

  const handleResolve = async () => {
    const resolutionNote = note.trim() || savedNote || 'Marked as resolved after review.'
    try {
      await updateDiscrepancy(discrepancy.id, { status: 'RESOLVED', resolutionNote })
      setStatusDraft('RESOLVED')
      setNote(resolutionNote)
      toast.success(`${discrepancy.id} marked as resolved`, {
        description: `${statusLabel(discrepancy.type)} on ${discrepancy.accountId} has been closed.`,
      })
    } catch (error) {
      toast.error('Could not resolve discrepancy', {
        description: error instanceof Error ? error.message : 'Please try again.',
      })
    }
  }

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={discrepancy.id}
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <StatusBadge status={discrepancy.status} />
          <span>
            {statusLabel(discrepancy.type)} · {discrepancy.accountId}
          </span>
        </span>
      }
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" size="sm" onClick={handleResolve} disabled={isResolved}>
            {isResolved ? (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                Discrepancy resolved
              </>
            ) : (
              'Mark as resolved'
            )}
          </Button>
        </>
      }
    >
      <DrawerSection title="Discrepancy information">
        <DetailList
          items={[
            { label: 'Discrepancy ID', value: <span className="font-medium">{discrepancy.id}</span> },
            {
              label: 'Discrepancy type',
              value: (
                <span className="inline-flex items-center gap-1.5">
                  <ToneDot tone={STATUS_TONES[discrepancy.type] ?? 'neutral'} />
                  {statusLabel(discrepancy.type)}
                </span>
              ),
            },
            { label: 'Status', value: <StatusBadge status={discrepancy.status} /> },
            { label: 'Account ID', value: discrepancy.accountId },
            { label: 'Created', value: formatDateTime(discrepancy.createdDate) },
            {
              label: 'Reconciliation run',
              value: (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false)
                    navigate(`/reconciliation?run=${discrepancy.runId}`)
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  {discrepancy.runId}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </button>
              ),
            },
            {
              label: 'Difference',
              value: showDifference ? (
                <span className="font-medium tabular-nums">
                  {formatSignedCurrency(discrepancy.difference, discrepancy.currency)}
                </span>
              ) : (
                <span className="text-muted-foreground">None</span>
              ),
            },
          ]}
        />
      </DrawerSection>

      <DrawerSection title="Source records">
        <div className="grid gap-3 sm:grid-cols-2">
          <LinkedRecord
            title="Bank record"
            icon={Landmark}
            present={hasBank}
            emptyLabel="No bank transaction is linked to this discrepancy."
            fields={[
              { label: 'Transaction ID', value: discrepancy.bankTransactionId ?? '—' },
              {
                label: 'Amount',
                value:
                  discrepancy.bankAmount !== null
                    ? formatCurrency(discrepancy.bankAmount, discrepancy.currency)
                    : '—',
              },
              {
                label: 'Value date',
                value: discrepancy.bankDate ? formatDate(discrepancy.bankDate) : '—',
              },
            ]}
          />
          <LinkedRecord
            title="Internal record"
            icon={BookOpen}
            present={hasInternal}
            emptyLabel="No internal ledger entry is linked to this discrepancy."
            fields={[
              { label: 'Reference ID', value: discrepancy.internalReferenceId ?? '—' },
              {
                label: 'Amount',
                value:
                  discrepancy.internalAmount !== null
                    ? formatCurrency(discrepancy.internalAmount, discrepancy.currency)
                    : '—',
              },
              {
                label: 'Posting date',
                value: discrepancy.internalDate ? formatDate(discrepancy.internalDate) : '—',
              },
            ]}
          />
        </div>
      </DrawerSection>

      <DrawerSection title="Difference explanation">
        <DifferenceNote
          input={{
            status: discrepancy.type,
            bankAmount: discrepancy.bankAmount,
            internalAmount: discrepancy.internalAmount,
            bankDate: discrepancy.bankDate ?? null,
            internalDate: discrepancy.internalDate ?? null,
            currency: discrepancy.currency,
          }}
        />
      </DrawerSection>

      <DrawerSection title="Resolution">
        <div className="mb-3.5">
          <Label htmlFor="discrepancy-status" className="mb-1.5">
            Discrepancy status
          </Label>
          <Select value={statusDraft} onValueChange={(value) => setStatusDraft(value as DiscrepancyStatus)}>
            <SelectTrigger id="discrepancy-status" aria-label="Discrepancy status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="UNDER_REVIEW">Under review</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="discrepancy-resolution-note" className="mb-1.5">
            Resolution notes
          </Label>
          <Textarea
            id="discrepancy-resolution-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Record the investigation outcome, correcting entry or supporting reference…"
            className="min-h-[92px]"
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-[12px] text-muted-foreground">
            {dirty ? 'Unsaved changes' : savedNote ? 'Notes are saved' : 'No notes recorded yet'}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={handleSave} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </DrawerSection>
    </DetailDrawer>
  )
}
