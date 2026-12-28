import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SAMPLE_BANK_CSV, SAMPLE_INTERNAL_CSV } from '@/data/mockUploads'
import { downloadFile } from '@/lib/utils'

interface ColumnSpec {
  name: string
  hint: string
}

const BANK_COLUMN_SPECS: ColumnSpec[] = [
  { name: 'transaction_id', hint: 'Unique bank transaction reference' },
  { name: 'account_id', hint: 'Internal account identifier' },
  { name: 'amount', hint: 'Decimal value, no currency symbols' },
  { name: 'currency', hint: 'ISO code, e.g. INR' },
  { name: 'transaction_date', hint: 'yyyy-mm-dd' },
  { name: 'description', hint: 'Narration text' },
]

const INTERNAL_COLUMN_SPECS: ColumnSpec[] = [
  { name: 'reference_id', hint: 'Unique internal ledger reference' },
  { name: 'account_id', hint: 'Internal account identifier' },
  { name: 'amount', hint: 'Decimal value, no currency symbols' },
  { name: 'currency', hint: 'ISO code, e.g. INR' },
  { name: 'transaction_date', hint: 'yyyy-mm-dd' },
  { name: 'description', hint: 'Ledger narration text' },
]

function ColumnList({ columns }: { columns: ColumnSpec[] }) {
  return (
    <ul className="grid gap-1.5">
      {columns.map((column) => (
        <li
          key={column.name}
          className="flex items-center justify-between gap-3 rounded-md border border-border bg-[#fbfcfd] px-2.5 py-1.5"
        >
          <code className="font-mono text-[12px] text-foreground">{column.name}</code>
          <span className="text-right text-[11.5px] text-muted-foreground">{column.hint}</span>
        </li>
      ))}
    </ul>
  )
}

export function CsvRequirements() {
  return (
    <Card>
      <CardHeader className="pb-4">
        <div>
          <CardTitle>CSV Format Requirements</CardTitle>
          <CardDescription>
            Files must be UTF-8 CSV with a header row and the columns below. Extra columns are ignored.
          </CardDescription>
        </div>
      </CardHeader>
      <div className="grid gap-5 px-5 pb-5 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-faint-foreground">
              Bank transactions
            </h4>
            <Button
              type="button"
              variant="link"
              size="xs"
              className="px-0 text-[12.5px]"
              onClick={() => {
                downloadFile('fintrack_bank_sample.csv', SAMPLE_BANK_CSV)
                toast.success('Bank sample CSV downloaded', { description: 'fintrack_bank_sample.csv' })
              }}
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download sample CSV
            </Button>
          </div>
          <ColumnList columns={BANK_COLUMN_SPECS} />
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-faint-foreground">
              Internal transactions
            </h4>
            <Button
              type="button"
              variant="link"
              size="xs"
              className="px-0 text-[12.5px]"
              onClick={() => {
                downloadFile('fintrack_internal_sample.csv', SAMPLE_INTERNAL_CSV)
                toast.success('Internal sample CSV downloaded', { description: 'fintrack_internal_sample.csv' })
              }}
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download sample CSV
            </Button>
          </div>
          <ColumnList columns={INTERNAL_COLUMN_SPECS} />
        </div>
      </div>
      <p className="border-t border-border px-5 py-3 text-[12px] text-muted-foreground">
        Tip: upload both sample files to see matched, mismatched, missing and duplicate records end to end. Dates also
        accept dd/mm/yyyy; amounts accept commas and the ₹ symbol.
      </p>
    </Card>
  )
}
