import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PaginationState, SortingState } from '@tanstack/react-table'
import type { ReconciliationStatus, Transaction, TransactionSource } from '@/types'
import { api, toTransaction } from '@/services/api'
import { useWorkspace } from '@/hooks/useWorkspace'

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

function dateString(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function useTransactions() {
  const { metrics } = useWorkspace()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [requestId, setRequestId] = useState(0)
  const [filters, setFilters] = useState<TransactionFilters>(defaultTransactionFilters)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'date', desc: true }])
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })

  useEffect(() => {
    let cancelled = false
    const now = new Date()
    const from = new Date(now)
    if (filters.dateRange !== 'ALL') {
      from.setDate(from.getDate() - (RANGE_DAYS[filters.dateRange] - 1))
    }
    const activeSort = sorting[0] ?? { id: 'date', desc: true }
    const sort = ['date', 'amount', 'accountId', 'id'].includes(activeSort.id)
      ? activeSort.id
      : 'date'
    setIsLoading(true)
    setError(null)
    api
      .getTransactions({
        search: filters.search.trim() || undefined,
        source: filters.source === 'ALL' ? undefined : filters.source,
        status: filters.status === 'ALL' ? undefined : filters.status,
        from: filters.dateRange === 'ALL' ? undefined : dateString(from),
        to: filters.dateRange === 'ALL' ? undefined : dateString(now),
        sort,
        direction: activeSort.desc ? 'desc' : 'asc',
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
      })
      .then((data) => {
        if (cancelled) return
        setTransactions(data.items.map(toTransaction))
        setTotalCount(data.total)
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Transactions could not be loaded.')
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [filters, sorting, pagination.pageIndex, pagination.pageSize, requestId])

  const reload = useCallback(() => {
    setRequestId((value) => value + 1)
  }, [])

  const summary = useMemo(() => ({
    total: metrics.totalTransactions,
    matched: metrics.matchedTransactions,
    unmatched: Math.max(0, metrics.totalTransactions - metrics.matchedTransactions),
  }), [metrics])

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
    rows: transactions,
    filteredCount: totalCount,
    summary,
  }
}

export type TransactionsState = ReturnType<typeof useTransactions>
