import { useNavigate } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DetailDrawer, DetailList, DrawerSection } from '@/components/shared/DetailDrawer'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { Transaction } from '@/types'
import { formatCurrency, formatDate } from '@/lib/utils'

const CURRENCY_NAMES: Record<string, string> = {
  INR: 'INR — Indian Rupee',
  USD: 'USD — US Dollar',
  EUR: 'EUR — Euro',
  GBP: 'GBP — British Pound',
}

interface TransactionDetailsProps {
  transaction: Transaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TransactionDetails({ transaction, open, onOpenChange }: TransactionDetailsProps) {
  const navigate = useNavigate()

  if (!transaction) {
    return (
      <DetailDrawer open={false} onOpenChange={onOpenChange} title="Transaction details">
        {null}
      </DetailDrawer>
    )
  }

  const sourceLabel = transaction.source === 'BANK' ? 'Bank statement' : 'Internal records'

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={transaction.id}
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <StatusBadge status={transaction.status} />
          <span>{sourceLabel}</span>
        </span>
      }
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!transaction.runId}
            onClick={() => {
              if (!transaction.runId) return
              onOpenChange(false)
              navigate(`/reconciliation?run=${transaction.runId}`)
            }}
          >
            View reconciliation run
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Button>
        </>
      }
    >
      <DrawerSection title="Transaction">
        <DetailList
          items={[
            { label: 'Transaction ID', value: <span className="font-medium">{transaction.id}</span> },
            { label: 'Account ID', value: transaction.accountId },
            {
              label: 'Amount',
              value: (
                <span className="text-[15px] font-semibold tabular-nums">
                  {formatCurrency(transaction.amount, transaction.currency)}
                </span>
              ),
            },
            {
              label: 'Currency',
              value: CURRENCY_NAMES[transaction.currency] ?? transaction.currency,
            },
            { label: 'Transaction date', value: formatDate(transaction.date) },
            {
              label: 'Description',
              value: <span className="text-pretty">{transaction.description}</span>,
            },
          ]}
        />
      </DrawerSection>

      <DrawerSection title="Reconciliation">
        <DetailList
          items={[
            { label: 'Source', value: sourceLabel },
            { label: 'Status', value: <StatusBadge status={transaction.status} /> },
            {
              label: 'Reconciliation run',
              value: transaction.runId ? (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false)
                    navigate(`/reconciliation?run=${transaction.runId}`)
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  {transaction.runId}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <span className="text-muted-foreground">Not linked to a run</span>
              ),
            },
          ]}
        />
      </DrawerSection>
    </DetailDrawer>
  )
}
