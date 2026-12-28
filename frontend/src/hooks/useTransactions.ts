import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PaginationState, SortingState } from '@tanstack/react-table'
import type { ReconciliationStatus, Transaction, TransactionSource } from '@/types'
import { api } from '@/services/api'
import { parseDate, toISODate } from '@/lib/utils'

export type DateRangeFilter = 'ALL' | '7D' | '30D' | '90D'

export interface TransactionFilters {
  search: string
  source: 'ALL' | TransactionSource
  status: 'ALL' | ReconciliationStatus
  dateRange: DateRangeFilter
}

export const defaultTransactionFilters: TransactionFilters = {
  search: '',
  source: 'ALL',
  status: 'ALL',
  dateRange: 'ALL',
}

const RANGE_DAYS: Record<Exclude<DateRangeFilter, 'ALL'>, number> = {
  '7D': 7,
  '30D': 30,
  '90D': 90,
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [requestId, setRequestId] = useState(0)
  const [filters, setFilters] = useState<TransactionFilters>(defaultTransactionFilters)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'date', desc: true }])
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    api
      .getTransactions()
      .then((data) => {
        if (cancelled) return
        setTransactions(data)
        setError(null)
      })
      .catch(() => {
        if (!cancelled) setError('Transactions could not be loaded. Check the API connection and try again.')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [requestId])

  const reload = useCallback(() => {
    setRequestId((value) => value + 1)
  }, [])

  const summary = useMemo(() => {
    const matched = transactions.filter((transaction) => transaction.status === 'MATCHED').length
    return { total: transactions.length, matched, unmatched: transactions.length - matched }
  }, [transactions])

  const latestDate = useMemo(
    () => transactions.reduce((latest, transaction) => (transaction.date > latest ? transaction.date : latest), ''),
    [transactions],
  )

  const filtered = useMemo(() => {
    const query = filters.search.trim().toLowerCase()
    let cutoff: string | null = null
    if (filters.dateRange !== 'ALL' && latestDate) {
      const cutoffDate = parseDate(latestDate)
      cutoffDate.setDate(cutoffDate.getDate() - (RANGE_DAYS[filters.dateRange] - 1))
      cutoff = toISODate(cutoffDate)
    }

    return transactions.filter((transaction) => {
      if (filters.source !== 'ALL' && transaction.source !== filters.source) return false
      if (filters.status !== 'ALL' && transaction.status !== filters.status) return false
      if (cutoff && transaction.date < cutoff) return false
      if (query) {
        const matches =
          transaction.id.toLowerCase().includes(query) ||
          transaction.accountId.toLowerCase().includes(query)
        if (!matches) return false
      }
      return true
    })
  }, [transactions, filters, latestDate])

  const sorted = useMemo(() => {
    const activeSort = sorting[0] ?? { id: 'date', desc: true }
    const rows = [...filtered]
    rows.sort((a, b) => {
      let result = 0
      switch (activeSort.id) {
        case 'amount':
          result = a.amount - b.amount
          break
        case 'accountId':
          result = a.accountId.localeCompare(b.accountId)
          break
        case 'id':
          result = a.id.localeCompare(b.id)
          break
        case 'status':
          result = a.status.localeCompare(b.status)
          break
        default:
          result = a.date.localeCompare(b.date)
      }
      return activeSort.desc ? -result : result
    })
    return rows
  }, [filtered, sorting])

  const rows = useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize
    return sorted.slice(start, start + pagination.pageSize)
  }, [sorted, pagination])

  const updateFilters = useCallback((patch: Partial<TransactionFilters>) => {
    setFilters((previous) => ({ ...previous, ...patch }))
    setPagination((previous) => ({ ...previous, pageIndex: 0 }))
  }, [])

  const resetFilters = useCallback(() => {
    setFilters(defaultTransactionFilters)
    setPagination((previous) => ({ ...previous, pageIndex: 0 }))
  }, [])

  const updatePagination = useCallback((updater: PaginationState | ((old: PaginationState) => PaginationState)) => {
    setPagination((previous) => {
      const next = typeof updater === 'function' ? updater(previous) : updater
      return next.pageSize !== previous.pageSize ? { ...next, pageIndex: 0 } : next
    })
  }, [])

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (filters.search.trim()) count += 1
    if (filters.source !== 'ALL') count += 1
    if (filters.status !== 'ALL') count += 1
    if (filters.dateRange !== 'ALL') count += 1
    return count
  }, [filters])

  return {
    isLoading,
    error,
    reload,
    filters,
    updateFilters,
    resetFilters,
    activeFilterCount,
    sorting,
    setSorting,
    pagination,
    setPagination: updatePagination,
    rows,
    filteredCount: sorted.length,
    summary,
  }
}

export type TransactionsState = ReturnType<typeof useTransactions>
