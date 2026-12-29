import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { BookOpen, Check, CircleCheck, Landmark, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DetailDrawer, DetailList, DrawerSection } from '@/components/shared/DetailDrawer'
import { DifferenceNote } from '@/components/shared/DifferenceNote'
import { StatusBadge, statusLabel } from '@/components/shared/StatusBadge'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { ReconciliationResult } from '@/types'
import { cn, formatCurrency, formatDate, formatSignedCurrency } from '@/lib/utils'

interface RecordField {
  label: string
  value: ReactNode
  differs?: boolean
}

function RecordCard({
  title,
  icon: Icon,
  fields,
  missingLabel,
}: {
  title: string
  icon: LucideIcon
  fields: RecordField[] | null
  missingLabel: string
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-lg border',
        fields ? 'border-border bg-card' : 'border-dashed border-border-strong bg-[#fbfcfd]',
      )}
    >
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="text-[12.5px] font-medium text-foreground">{title}</span>
      </div>
      {fields ? (
        <div className="space-y-0.5 p-2">
          {fields.map((field) => (
            <div
              key={field.label}
              className={cn('rounded-md px-2 py-1.5', field.differs && 'bg-warning-soft/70')}
            >
              <p className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>{field.label}</span>
                {field.differs && <span className="font-medium text-warning">Differs</span>}
              </p>
              <p className="mt-0.5 break-words text-[12.5px] font-medium text-foreground">{field.value}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="px-3 py-6 text-center text-[12.5px] text-muted-foreground">{missingLabel}</p>
      )}
    </div>
  )
}

interface ComparisonDrawerProps {
  result: ReconciliationResult | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ComparisonDrawer({ result, open, onOpenChange }: ComparisonDrawerProps) {
  const { discrepancies, resolveResult } = useWorkspace()
  const [note, setNote] = useState('')

  useEffect(() => {
    setNote('')
  }, [result?.id])

  const related = useMemo(() => {
    if (!result) return undefined
    return discrepancies.find(
      (discrepancy) =>
        discrepancy.runId === result.runId &&
        discrepancy.accountId === result.accountId &&
        discrepancy.bankTransactionId === result.bankTransactionId &&
        discrepancy.internalReferenceId === result.internalReferenceId,
    )
  }, [discrepancies, result])

  if (!result) {
    return (
      <DetailDrawer open={false} onOpenChange={onOpenChange} title="Comparison">
        {null}
      </DetailDrawer>
    )
  }

  const isMatched = result.status === 'MATCHED'
  const isResolved = related?.status === 'RESOLVED'
  const amountDiffers =
    result.bankAmount !== null && result.internalAmount !== null && result.bankAmount !== result.internalAmount
  const dateDiffers = Boolean(result.bankDate && result.internalDate && result.bankDate !== result.internalDate)
  const showDifferenceValue = !isMatched && result.status !== 'DUPLICATE' && result.difference !== 0

  const handleResolve = async () => {
    try {
      const discrepancy = await resolveResult(result, note)
      toast.success(`${discrepancy.id} marked as resolved`, {
        description: `${statusLabel(result.status)} on ${result.accountId} has been closed.`,
      })
      setNote('')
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
      size="wide"
      title={`Account ${result.accountId}`}
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <StatusBadge status={result.status} />
          <span>
            {result.id} · {result.runId}
          </span>
        </span>
      }
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {!isMatched && (
            <Button type="button" size="sm" onClick={handleResolve} disabled={isResolved}>
              {isResolved ? (
                <>
                  <Check className="size-3.5" aria-hidden="true" />
                  Discrepancy resolved
                </>
              ) : (
                <>
                  <CircleCheck className="size-3.5" aria-hidden="true" />
                  Resolve discrepancy
                </>
              )}
            </Button>
          )}
        </>
      }
    >
      <DrawerSection title="Record comparison">
        <div className="grid gap-3 sm:grid-cols-2">
          <RecordCard
            title="Bank record"
            icon={Landmark}
            missingLabel="No matching bank transaction was found for this account."
            fields={
              result.bankTransactionId
                ? [
                    { label: 'Transaction ID', value: result.bankTransactionId },
                    {
                      label: 'Amount',
                      value: formatCurrency(result.bankAmount ?? 0, result.currency),
                      differs: amountDiffers,
                    },
                    {
                      label: 'Value date',
                      value: result.bankDate ? formatDate(result.bankDate) : '—',
                      differs: dateDiffers,
                    },
                    { label: 'Description', value: result.bankDescription || '—' },
                  ]
                : null
            }
          />
          <RecordCard
            title="Internal record"
            icon={BookOpen}
            missingLabel="No matching internal ledger entry was found for this account."
            fields={
              result.internalReferenceId
                ? [
                    { label: 'Reference ID', value: result.internalReferenceId },
                    {
                      label: 'Amount',
                      value: formatCurrency(result.internalAmount ?? 0, result.currency),
                      differs: amountDiffers,
                    },
                    {
                      label: 'Posting date',
                      value: result.internalDate ? formatDate(result.internalDate) : '—',
                      differs: dateDiffers,
                    },
                    { label: 'Description', value: result.internalDescription || '—' },
                  ]
                : null
            }
          />
        </div>
      </DrawerSection>

      <DrawerSection title="Difference explanation">
        <DifferenceNote input={result} />

        <DetailList
          className="mt-4"
          items={[
            {
              label: 'Difference',
              value: showDifferenceValue ? (
                <span className="font-medium tabular-nums">{formatSignedCurrency(result.difference, result.currency)}</span>
              ) : (
                <span className="text-muted-foreground">None</span>
              ),
            },
            { label: 'Currency', value: result.currency },
            { label: 'Reconciliation run', value: result.runId },
          ]}
        />
      </DrawerSection>

      <DrawerSection title="Discrepancy & resolution">
        {isMatched ? (
          <p className="text-[12.5px] text-muted-foreground">
            This comparison is matched, so no discrepancy record is linked to it.
          </p>
        ) : (
          <>
            <DetailList
              items={[
                {
                  label: 'Discrepancy',
                  value: related ? (
                    <span className="font-medium">{related.id}</span>
                  ) : (
                    <span className="text-muted-foreground">Not raised yet</span>
                  ),
                },
                {
                  label: 'Status',
                  value: related ? (
                    <StatusBadge status={related.status} />
                  ) : (
                    <span className="text-muted-foreground">Created as resolved when you submit</span>
                  ),
                },
              ]}
            />

            {related?.resolutionNote && (
              <div className="mt-3 rounded-lg border border-border bg-[#fbfcfd] px-3 py-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-faint-foreground">
                  Resolution note
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-neutral-ink">{related.resolutionNote}</p>
              </div>
            )}

            {!isResolved && (
              <div className="mt-3.5">
                <Label htmlFor="comparison-resolution-note" className="mb-1.5">
                  Add resolution note <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id="comparison-resolution-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Explain how this difference was investigated or corrected…"
                  className="min-h-[76px]"
                />
              </div>
            )}
          </>
        )}
      </DrawerSection>
    </DetailDrawer>
  )
}
