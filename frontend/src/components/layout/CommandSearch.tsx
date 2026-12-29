import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  ChevronRight,
  CloudUpload,
  FileChartColumn,
  GitCompareArrows,
  LayoutDashboard,
  ListChecks,
  Search,
  Settings,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useWorkspace } from '@/hooks/useWorkspace'
import { api, toTransaction } from '@/services/api'
import type { Transaction } from '@/types'
import { cn, formatCurrency } from '@/lib/utils'

interface PageEntry {
  label: string
  to: string
  section: string
  icon: LucideIcon
}

const PAGES: PageEntry[] = [
  { label: 'Dashboard', to: '/dashboard', section: 'Overview', icon: LayoutDashboard },
  { label: 'All Transactions', to: '/transactions', section: 'Transactions', icon: ArrowLeftRight },
  { label: 'Upload Files', to: '/upload', section: 'Transactions', icon: CloudUpload },
  { label: 'Reconciliation', to: '/reconciliation', section: 'Transactions', icon: GitCompareArrows },
  { label: 'Discrepancies', to: '/discrepancies', section: 'Transactions', icon: TriangleAlert },
  { label: 'Reports', to: '/reports', section: 'Reporting', icon: FileChartColumn },
  { label: 'Processing Jobs', to: '/jobs', section: 'System', icon: ListChecks },
  { label: 'Settings', to: '/settings', section: 'System', icon: Settings },
]

interface SearchResult {
  id: string
  group: string
  title: string
  subtitle: string
  to: string
  icon: LucideIcon
}

interface CommandSearchProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandSearch({ open, onOpenChange }: CommandSearchProps) {
  const navigate = useNavigate()
  const { runs, discrepancies } = useWorkspace()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [transactionsLoading, setTransactionsLoading] = useState(false)
  const [transactionSearchError, setTransactionSearchError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setActiveIndex(0)
    }
  }, [open])

  useEffect(() => {
    const needle = query.trim()
    if (!open || !needle) {
      setTransactions([])
      setTransactionSearchError(null)
      return
    }
    let cancelled = false
    const timeout = window.setTimeout(() => {
      setTransactionsLoading(true)
      setTransactionSearchError(null)
      api
      .getTransactions({ search: needle, limit: 10, offset: 0 })
      .then((data) => {
        if (cancelled) return
        setTransactions(data.items.map(toTransaction))
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setTransactionSearchError(
            error instanceof Error ? error.message : 'Transaction search is unavailable.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setTransactionsLoading(false)
      })
    }, 180)
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [open, query])

  const results = useMemo<SearchResult[]>(() => {
    const needle = query.trim().toLowerCase()

    const pages: SearchResult[] = PAGES.filter(
      (page) =>
        !needle ||
        page.label.toLowerCase().includes(needle) ||
        page.section.toLowerCase().includes(needle),
    ).map((page) => ({
      id: `page-${page.to}`,
      group: 'Pages',
      title: page.label,
      subtitle: page.section,
      to: page.to,
      icon: page.icon,
    }))

    if (!needle) return pages

    const transactionResults: SearchResult[] = transactions
      .filter(
        (transaction) =>
          transaction.id.toLowerCase().includes(needle) ||
          transaction.accountId.toLowerCase().includes(needle),
      )
      .slice(0, 4)
      .map((transaction) => ({
        id: `txn-${transaction.id}-${transaction.source}-${transaction.amount}`,
        group: 'Transactions',
        title: `${transaction.id} · ${transaction.accountId}`,
        subtitle: `${transaction.source === 'BANK' ? 'Bank' : 'Internal'} · ${formatCurrency(transaction.amount, transaction.currency)}`,
        to: '/transactions',
        icon: ArrowLeftRight,
      }))

    const discrepancyResults: SearchResult[] = discrepancies
      .filter(
        (discrepancy) =>
          discrepancy.id.toLowerCase().includes(needle) ||
          discrepancy.accountId.toLowerCase().includes(needle),
      )
      .slice(0, 3)
      .map((discrepancy) => ({
        id: `disc-${discrepancy.id}`,
        group: 'Discrepancies',
        title: `${discrepancy.id} · ${discrepancy.accountId}`,
        subtitle: `${discrepancy.type.replace(/_/g, ' ').toLowerCase()} · ${discrepancy.status.replace('_', ' ').toLowerCase()}`,
        to: '/discrepancies',
        icon: TriangleAlert,
      }))

    const runResults: SearchResult[] = runs
      .filter(
        (run) =>
          run.id.toLowerCase().includes(needle) ||
          run.bankFile.toLowerCase().includes(needle) ||
          run.internalFile.toLowerCase().includes(needle),
      )
      .slice(0, 3)
      .map((run) => ({
        id: `run-${run.id}`,
        group: 'Reconciliation runs',
        title: run.id,
        subtitle: `${run.bankFile} ↔ ${run.internalFile}`,
        to: `/reconciliation?run=${run.id}`,
        icon: GitCompareArrows,
      }))

    return [...pages, ...transactionResults, ...discrepancyResults, ...runResults]
  }, [query, transactions, discrepancies, runs])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const selectResult = (result: SearchResult) => {
    navigate(result.to)
    onOpenChange(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(results.length - 1, index + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(0, index - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const result = results[activeIndex]
      if (result) selectResult(result)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[14%] max-w-[560px] translate-y-0 gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
      >
        <DialogTitle className="sr-only">Search FinTrack</DialogTitle>
        <DialogDescription className="sr-only">
          Search for pages, transactions, discrepancies and reconciliation runs.
        </DialogDescription>

        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-faint-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search pages, transactions, runs, discrepancies…"
            aria-label="Search pages and records"
            className="h-12 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-faint-foreground"
          />
          <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10.5px] font-medium text-muted-foreground sm:block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <p className="text-[13px] font-medium text-foreground">
                {transactionSearchError ? 'Search could not complete' : 'No results found'}
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                {transactionSearchError ?? `Nothing matches “${query.trim()}”. Try a transaction ID, account ID or run ID.`}
              </p>
            </div>
          ) : (
            results.map((result, index) => {
              const Icon = result.icon
              const showGroup = index === 0 || results[index - 1].group !== result.group
              return (
                <Fragment key={result.id}>
                  {showGroup && (
                    <p className="px-2 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-faint-foreground">
                      {result.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => selectResult(result)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left outline-none transition-colors',
                      index === activeIndex ? 'bg-accent' : 'hover:bg-accent/70',
                    )}
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-foreground">{result.title}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{result.subtitle}</span>
                    </span>
                    <ChevronRight className="size-3.5 shrink-0 text-faint-foreground" aria-hidden="true" />
                  </button>
                </Fragment>
              )
            })
          )}
          {transactionsLoading && query.trim() && (
            <p className="px-2 py-1.5 text-[11.5px] text-faint-foreground">Loading transaction index…</p>
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-border bg-[#fbfcfd] px-4 py-2 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-border bg-card px-1 py-0.5 font-sans text-[10px] leading-none">↑</kbd>
            <kbd className="rounded border border-border bg-card px-1 py-0.5 font-sans text-[10px] leading-none">↓</kbd>
            Navigate
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-border bg-card px-1 py-0.5 font-sans text-[10px] leading-none">↵</kbd>
            Open
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <kbd className="rounded border border-border bg-card px-1 py-0.5 font-sans text-[10px] leading-none">esc</kbd>
            Close
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
