import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReconciliationResult, ReconciliationRun } from '@/types'
import { summarizeResults, type ReconciliationSummary } from '@/lib/reconcile'
import { useWorkspace } from '@/hooks/useWorkspace'

export type ResultFilter = 'all' | 'matched' | 'mismatched' | 'missing' | 'duplicate'

const FILTER_STATUSES: Record<Exclude<ResultFilter, 'all'>, ReconciliationResult['status'][]> = {
  matched: ['MATCHED'],
  mismatched: ['AMOUNT_MISMATCH', 'DATE_MISMATCH', 'REVIEW_REQUIRED'],
  missing: ['MISSING_IN_BANK', 'MISSING_IN_INTERNAL'],
  duplicate: ['DUPLICATE'],
}

export const RESULT_PAGE_SIZE = 8

export function matchesResultFilter(result: ReconciliationResult, filter: ResultFilter) {
  if (filter === 'all') return true
  return FILTER_STATUSES[filter].includes(result.status)
}

export function useReconciliation(requestedRunId: string | null) {
  const { runs, resultsByRun, loadResults } = useWorkspace()
  const [statusFilter, setStatusFilterState] = useState<ResultFilter>('all')
  const [search, setSearchState] = useState('')
  const [pageIndex, setPageIndex] = useState(0)
  const [resultsLoading, setResultsLoading] = useState(false)
  const [resultsError, setResultsError] = useState<string | null>(null)
  const [retryVersion, setRetryVersion] = useState(0)

  const latestCompletedRun = useMemo(
    () => runs.find((run) => run.status === 'COMPLETED') ?? null,
    [runs],
  )

  const requestedRun: ReconciliationRun | null = requestedRunId
    ? runs.find((run) => run.id === requestedRunId) ?? null
    : null

  const runNotFound = Boolean(requestedRunId) && requestedRun === null
  const activeRun = requestedRun ?? latestCompletedRun
  const activeRunId = activeRun?.id
  const cachedResults = activeRunId ? resultsByRun[activeRunId] : undefined

  useEffect(() => {
    if (!activeRunId || activeRun?.status !== 'COMPLETED' || cachedResults !== undefined) {
      setResultsLoading(false)
      setResultsError(null)
      return
    }

    let cancelled = false
    setResultsLoading(true)
    setResultsError(null)
    void loadResults(activeRunId)
      .catch((error) => {
        if (!cancelled) {
          setResultsError(error instanceof Error ? error.message : 'Reconciliation results could not be loaded.')
        }
      })
      .finally(() => {
        if (!cancelled) setResultsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [activeRun?.status, activeRunId, cachedResults, loadResults, retryVersion])

  const results = cachedResults ?? []
  const retryResults = useCallback(() => {
    setResultsError(null)
    setRetryVersion((version) => version + 1)
  }, [])

  const summary: ReconciliationSummary = useMemo(
    () => ({ comparisons: results.length, ...summarizeResults(results) }),
    [results],
  )

  const filterCounts = useMemo(
    () => ({
      all: results.length,
      matched: summary.matched,
      mismatched: summary.amountMismatch + summary.dateMismatch + summary.reviewRequired,
      missing: summary.missingInBank + summary.missingInInternal,
      duplicate: summary.duplicates,
    }),
    [results.length, summary],
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return results.filter((result) => {
      if (!matchesResultFilter(result, statusFilter)) return false
      if (!query) return true
      return (
        result.accountId.toLowerCase().includes(query) ||
        (result.bankTransactionId ?? '').toLowerCase().includes(query) ||
        (result.internalReferenceId ?? '').toLowerCase().includes(query)
      )
    })
  }, [results, statusFilter, search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / RESULT_PAGE_SIZE))
  const safePageIndex = Math.min(pageIndex, pageCount - 1)
  const pagedResults = useMemo(
    () => filtered.slice(safePageIndex * RESULT_PAGE_SIZE, (safePageIndex + 1) * RESULT_PAGE_SIZE),
    [filtered, safePageIndex],
  )

  const setStatusFilter = useCallback((next: ResultFilter) => {
    setStatusFilterState(next)
    setPageIndex(0)
  }, [])

  const setSearch = useCallback((next: string) => {
    setSearchState(next)
    setPageIndex(0)
  }, [])

  return {
    activeRun,
    isRequestedRun: Boolean(requestedRun),
    runNotFound,
    latestRun: latestCompletedRun,
    resultsLoading,
    resultsError,
    retryResults,
    results,
    summary,
    filterCounts,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    filteredCount: filtered.length,
    pagedResults,
    pageIndex: safePageIndex,
    pageCount,
    setPageIndex,
  }
}

export type ReconciliationState = ReturnType<typeof useReconciliation>
