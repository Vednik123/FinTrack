package com.fintrack.service;

import com.fintrack.entity.Transaction;
import com.fintrack.enums.ReconciliationStatus;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * Exercises deterministic one-to-one reconciliation and discrepancy handling.
 */
class ReconciliationEngineTest {

    private final ReconciliationEngine engine = new ReconciliationEngine();

    @Test
    void comparesExactAmountsWithoutScaleSensitiveEquality() {
        ReconciliationDecision decision = engine.reconcile(
                List.of(transaction("R-1", "A-1", "USD", "10.00", "2026-10-01")),
                List.of(transaction("R-1", "A-1", "USD", "10.0000", "2026-10-01")))
                .getFirst();

        assertEquals(ReconciliationStatus.MATCHED, decision.status());
    }

    @Test
    void prioritizesAmountMismatchThenDateMismatch() {
        ReconciliationDecision amountMismatch = engine.reconcile(
                List.of(transaction("R-1", "A-1", "USD", "-10.00", "2026-10-01")),
                List.of(transaction("R-1", "A-1", "USD", "-8.75", "2026-10-02")))
                .getFirst();
        ReconciliationDecision dateMismatch = engine.reconcile(
                List.of(transaction("R-2", "A-1", "USD", "10", "2026-10-01")),
                List.of(transaction("R-2", "A-1", "USD", "10.00", "2026-10-02")))
                .getFirst();

        assertEquals(ReconciliationStatus.AMOUNT_MISMATCH, amountMismatch.status());
        assertEquals(new BigDecimal("-1.25"), amountMismatch.differenceAmount());
        assertEquals(ReconciliationStatus.DATE_MISMATCH, dateMismatch.status());
    }

    @Test
    void neverMatchesDifferentAccountsOrCurrencies() {
        List<ReconciliationDecision> accountMismatch = engine.reconcile(
                List.of(transaction("R-1", "A-1", "USD", "10", "2026-10-01")),
                List.of(transaction("R-1", "A-2", "USD", "10", "2026-10-01")));
        List<ReconciliationDecision> currencyMismatch = engine.reconcile(
                List.of(transaction("R-2", "A-1", "USD", "10", "2026-10-01")),
                List.of(transaction("R-2", "A-1", "EUR", "10", "2026-10-01")));

        assertEquals(ReconciliationStatus.REVIEW_REQUIRED,
                accountMismatch.getFirst().status());
        assertEquals(ReconciliationStatus.REVIEW_REQUIRED,
                currencyMismatch.getFirst().status());
    }

    @Test
    void reportsMissingAndDuplicateReferencesWithoutSuccessfulMatches() {
        List<ReconciliationDecision> decisions = engine.reconcile(
                List.of(
                        transaction("DUP", "A-1", "USD", "1", "2026-10-01"),
                        transaction("DUP", "A-1", "USD", "1", "2026-10-01"),
                        transaction("BANK-ONLY", "A-2", "USD", "2", "2026-10-01")),
                List.of(
                        transaction("DUP", "A-1", "USD", "1", "2026-10-01"),
                        transaction("INTERNAL-ONLY", "A-3", "EUR", "3", "2026-10-01")));

        assertEquals(5, decisions.size());
        assertEquals(3, decisions.stream()
                .filter(result -> result.status() == ReconciliationStatus.DUPLICATE)
                .count());
        assertEquals(1, decisions.stream()
                .filter(result -> result.status() == ReconciliationStatus.MISSING_IN_INTERNAL)
                .count());
        assertEquals(1, decisions.stream()
                .filter(result -> result.status() == ReconciliationStatus.MISSING_IN_BANK)
                .count());
        assertEquals(0, decisions.stream()
                .filter(result -> result.status() == ReconciliationStatus.MATCHED)
                .count());
    }

    @Test
    void reportsAllInputTransactionsAndHandlesEmptySides() {
        List<Transaction> bank = List.of(
                transaction("R-1", "A-1", "USD", "1", "2026-10-01"),
                transaction("R-2", "A-2", "USD", "2", "2026-10-01"));
        List<ReconciliationDecision> decisions =
                engine.reconcile(bank, List.of());

        assertEquals(2, decisions.size());
        assertEquals(2, decisions.stream()
                .filter(result -> result.status() == ReconciliationStatus.MISSING_IN_INTERNAL)
                .count());
        assertEquals(0, engine.reconcile(List.of(), List.of()).size());
        assertNull(decisions.getFirst().internalTransaction());
    }

    private Transaction transaction(
            String reference,
            String account,
            String currency,
            String amount,
            String date) {
        Transaction transaction = new Transaction();
        transaction.setTransactionReference(reference);
        transaction.setAccountNumber(account);
        transaction.setCurrency(currency);
        transaction.setAmount(new BigDecimal(amount));
        transaction.setTransactionDate(LocalDate.parse(date));
        return transaction;
    }
}
