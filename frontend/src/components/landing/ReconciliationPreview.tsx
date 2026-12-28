import { cn } from '@/lib/utils'

const SUMMARY = [
  { value: '4,812', label: 'Compared' },
  { value: '4,388', label: 'Matched' },
  { value: '424', label: 'Discrepancies' },
]

const ROWS = [
  { account: 'ACC-1042', reference: 'TXN-88213 → REF-5521', amount: '₹48,500.00', status: 'Matched', tone: 'success' },
  { account: 'ACC-1042', reference: 'TXN-88214 → REF-5522', amount: '₹12,000.00', status: 'Amount mismatch', tone: 'warning' },
  { account: 'ACC-1067', reference: 'TXN-88215 → REF-5523', amount: '₹7,450.00', status: 'Date mismatch', tone: 'warning' },
  { account: 'ACC-1090', reference: 'TXN-88216 → no ledger line', amount: '₹2,30,000.00', status: 'Missing in internal', tone: 'danger' },
  { account: 'ACC-1143', reference: 'no bank line → REF-5529', amount: '₹18,900.00', status: 'Missing in bank', tone: 'danger' },
] as const

const TONE_STYLES: Record<(typeof ROWS)[number]['tone'], string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

const TONE_TEXT: Record<(typeof ROWS)[number]['tone'], string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

export function ReconciliationPreview() {
  return (
    <figure className="relative mx-auto w-full max-w-[560px]">
      <div
        className="absolute -bottom-5 -left-4 -right-4 top-8 rounded-[22px] bg-primary-soft sm:-left-6 sm:-right-6"
        aria-hidden="true"
      />
      <figcaption className="sr-only">
        Sample reconciliation run comparing a bank statement with an internal ledger: of 4,812 records, 4,388 matched
        and 424 were flagged as amount mismatches, date mismatches or missing entries.
      </figcaption>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[0_22px_55px_-28px_rgba(23,32,51,0.4)]">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-medium tracking-[0.02em] text-faint-foreground">RUN-2041</p>
            <p className="mt-1 truncate text-[13px] font-semibold text-foreground">
              hdfc_statement_dec.csv vs internal_ledger_dec.csv
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11.5px] font-medium text-success">
            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
            Completed
          </span>
        </div>

        <dl className="grid grid-cols-3 divide-x divide-border border-b border-border">
          {SUMMARY.map((item) => (
            <div key={item.label} className="px-4 py-3 sm:px-5">
              <dd className="text-[17px] font-semibold leading-none tracking-[-0.01em] tabular-nums text-foreground">
                {item.value}
              </dd>
              <dt className="mt-1.5 text-[11px] leading-none text-muted-foreground">{item.label}</dt>
            </div>
          ))}
        </dl>

        <ul className="divide-y divide-border">
          {ROWS.map((row) => (
            <li key={row.reference} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
              <span className={cn('size-1.5 shrink-0 rounded-full', TONE_STYLES[row.tone])} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline gap-2 text-[12.5px] font-medium text-foreground">
                  <span className="truncate">{row.account}</span>
                  <span className="hidden truncate font-mono text-[11px] font-normal text-faint-foreground sm:inline">
                    {row.reference}
                  </span>
                </p>
                <p className={cn('mt-0.5 text-[11.5px] font-medium', TONE_TEXT[row.tone])}>{row.status}</p>
              </div>
              <span className="shrink-0 text-[12.5px] font-medium tabular-nums text-foreground">{row.amount}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/70 px-4 py-2.5 text-[11.5px] text-muted-foreground sm:px-5">
          <span>Account · Amount · Currency · Date ±2 days</span>
          <span className="shrink-0 font-medium text-neutral-ink">Matching rules</span>
        </div>
      </div>
    </figure>
  )
}
