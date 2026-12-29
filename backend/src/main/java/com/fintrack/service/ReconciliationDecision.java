package com.fintrack.service;

import com.fintrack.entity.Transaction;
import com.fintrack.enums.ReconciliationStatus;

import java.math.BigDecimal;

/**
 * Pure reconciliation-engine decision before it is persisted as a result entity.
 *
 * @param bankTransaction bank-side transaction, or null for an internal-only record
 * @param internalTransaction internal-side transaction, or null for a bank-only record
 * @param status classification of this comparison
 * @param differenceAmount bank amount minus internal amount when amounts differ
 * @param remarks explanation suitable for the API response
 */
public record ReconciliationDecision(
        Transaction bankTransaction,
        Transaction internalTransaction,
        ReconciliationStatus status,
        BigDecimal differenceAmount,
        String remarks) {
}
