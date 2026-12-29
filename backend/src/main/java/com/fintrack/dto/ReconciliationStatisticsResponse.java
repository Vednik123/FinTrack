package com.fintrack.dto;

import com.fintrack.enums.JobStatus;
import com.fintrack.enums.ReconciliationStatus;
import org.eclipse.microprofile.openapi.annotations.media.Schema;

import java.util.Map;
import java.util.UUID;

/**
 * Summarizes source-transaction totals and persisted reconciliation outcomes.
 *
 * @param jobId reconciliation job identifier
 * @param jobStatus current job status
 * @param totalTransactions number of source transactions across both sides
 * @param matchedTransactions number of source transactions in MATCHED pairs
 * @param discrepancyCount number of source transactions not in MATCHED pairs
 * @param resultCounts number of persisted result rows for each status
 */
@Schema(description = "Job totals and persisted reconciliation result counts")
public record ReconciliationStatisticsResponse(
        UUID jobId,
        JobStatus jobStatus,
        int totalTransactions,
        int matchedTransactions,
        int discrepancyCount,
        Map<ReconciliationStatus, Long> resultCounts) {

    public ReconciliationStatisticsResponse {
        resultCounts = Map.copyOf(resultCounts);
    }
}
