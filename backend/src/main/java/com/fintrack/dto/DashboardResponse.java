package com.fintrack.dto;

import com.fintrack.enums.JobStatus;
import com.fintrack.enums.ReconciliationStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Account-scoped operational metrics and chart data based on persisted records.
 */
public record DashboardResponse(
        Metrics metrics,
        List<ActivityPoint> activity,
        Map<ReconciliationStatus, Long> resultCounts,
        List<MonthlyTrendPoint> successTrend,
        List<RecentRun> recentRuns) {

    /**
     * Reconciliation and transaction totals.
     */
    public record Metrics(
            long totalTransactions,
            long matchedTransactions,
            long discrepancies,
            long totalJobs,
            long processingJobs,
            double totalTransactionsChange,
            double matchRate,
            double discrepancyRate) {
    }

    /**
     * Daily transaction volume grouped by source.
     */
    public record ActivityPoint(LocalDate date, long bank, long internal) {
    }

    /**
     * Monthly completion volume and matched source-record ratio.
     */
    public record MonthlyTrendPoint(String period, double rate, long volume) {
    }

    /**
     * Summary fields shown in the recent runs table.
     */
    public record RecentRun(
            UUID id,
            String jobName,
            String bankFile,
            String internalFile,
            JobStatus status,
            int totalTransactions,
            int matchedTransactions,
            int discrepancies,
            LocalDateTime createdAt,
            Long durationSeconds) {
    }
}
