package com.fintrack.dto;

import com.fintrack.enums.DiscrepancyStatus;
import com.fintrack.enums.ReconciliationStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Flattened discrepancy details for the review workspace.
 */
public record DiscrepancyResponse(
        UUID id,
        UUID runId,
        String accountId,
        String bankTransactionId,
        String internalReferenceId,
        ReconciliationStatus type,
        BigDecimal bankAmount,
        BigDecimal internalAmount,
        LocalDate bankDate,
        LocalDate internalDate,
        String currency,
        BigDecimal difference,
        DiscrepancyStatus status,
        LocalDateTime createdDate,
        String resolutionNote) {
}
