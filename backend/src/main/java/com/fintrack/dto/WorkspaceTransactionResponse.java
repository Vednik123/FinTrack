package com.fintrack.dto;

import com.fintrack.enums.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Transaction row with its actual reconciliation state for the workspace table.
 */
public record WorkspaceTransactionResponse(
        UUID id,
        String transactionReference,
        String accountNumber,
        TransactionType source,
        BigDecimal amount,
        String currency,
        LocalDate transactionDate,
        String description,
        String status,
        UUID runId) {
}
