package com.fintrack.service;

import com.fintrack.entity.Transaction;
import com.fintrack.enums.ReconciliationStatus;

import jakarta.enterprise.context.ApplicationScoped;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;

/**
 * Deterministically compares bank and internal transactions without persistence.
 *
 * Matching priority is: duplicate-reference detection; then one-to-one reference,
 * account, and currency comparison; then amount; then date. References that are
 * duplicated on either side are never auto-matched. A single reference on both
 * sides with different accounts or currencies is REVIEW_REQUIRED, not a match.
 */
@ApplicationScoped
public class ReconciliationEngine {

    private static final Comparator<Transaction> TRANSACTION_ORDER =
            Comparator.comparing(Transaction::getAccountNumber,
                            Comparator.nullsFirst(String::compareTo))
                    .thenComparing(Transaction::getCurrency,
                            Comparator.nullsFirst(String::compareTo))
                    .thenComparing(Transaction::getAmount,
                            Comparator.nullsFirst(BigDecimal::compareTo))
                    .thenComparing(Transaction::getTransactionDate,
                            Comparator.nullsFirst(Comparator.naturalOrder()))
                    .thenComparing(
                            transaction -> idString(transaction.getId()));

    /**
     * Creates exactly one decision for each input transaction, pairing records
     * only when their reference is unambiguous on both sides.
     *
     * @param bankTransactions transactions imported from BANK files
     * @param internalTransactions transactions imported from INTERNAL files
     * @return stable reconciliation decisions
     */
    public List<ReconciliationDecision> reconcile(
            List<Transaction> bankTransactions,
            List<Transaction> internalTransactions) {
        Map<String, List<Transaction>> bankByReference =
                groupByReference(bankTransactions);
        Map<String, List<Transaction>> internalByReference =
                groupByReference(internalTransactions);
        TreeSet<String> references = new TreeSet<>();
        references.addAll(bankByReference.keySet());
        references.addAll(internalByReference.keySet());

        List<ReconciliationDecision> decisions = new ArrayList<>();
        appendTransactionsWithoutReference(bankTransactions, decisions, true);
        appendTransactionsWithoutReference(internalTransactions, decisions, false);

        for (String reference : references) {
            List<Transaction> bank = bankByReference.getOrDefault(reference, List.of());
            List<Transaction> internal =
                    internalByReference.getOrDefault(reference, List.of());
            bank = ordered(bank);
            internal = ordered(internal);

            if (bank.size() > 1 || internal.size() > 1) {
                appendDuplicates(bank, internal, decisions);
            } else if (bank.size() == 1 && internal.size() == 1) {
                decisions.add(compare(bank.getFirst(), internal.getFirst()));
            } else if (bank.size() == 1) {
                decisions.add(new ReconciliationDecision(
                        bank.getFirst(),
                        null,
                        ReconciliationStatus.MISSING_IN_INTERNAL,
                        null,
                        "No internal transaction has this reference"));
            } else if (internal.size() == 1) {
                decisions.add(new ReconciliationDecision(
                        null,
                        internal.getFirst(),
                        ReconciliationStatus.MISSING_IN_BANK,
                        null,
                        "No bank transaction has this reference"));
            }
        }

        return List.copyOf(decisions);
    }

    private Map<String, List<Transaction>> groupByReference(
            List<Transaction> transactions) {
        Map<String, List<Transaction>> grouped = new HashMap<>();
        for (Transaction transaction : transactions) {
            String reference = transaction.getTransactionReference();
            if (reference != null && !reference.isBlank()) {
                grouped.computeIfAbsent(reference, ignored -> new ArrayList<>())
                        .add(transaction);
            }
        }
        return grouped;
    }

    private void appendTransactionsWithoutReference(
            List<Transaction> transactions,
            List<ReconciliationDecision> decisions,
            boolean bankSide) {
        for (Transaction transaction : transactions) {
            if (transaction.getTransactionReference() == null
                    || transaction.getTransactionReference().isBlank()) {
                decisions.add(new ReconciliationDecision(
                        bankSide ? transaction : null,
                        bankSide ? null : transaction,
                        ReconciliationStatus.REVIEW_REQUIRED,
                        null,
                        "Transaction reference is missing; manual review is required"));
            }
        }
    }

    private void appendDuplicates(
            List<Transaction> bank,
            List<Transaction> internal,
            List<ReconciliationDecision> decisions) {
        String remarks =
                "Reference occurs more than once on at least one side; records were not auto-matched";
        for (Transaction transaction : bank) {
            decisions.add(new ReconciliationDecision(
                    transaction,
                    null,
                    ReconciliationStatus.DUPLICATE,
                    null,
                    remarks));
        }
        for (Transaction transaction : internal) {
            decisions.add(new ReconciliationDecision(
                    null,
                    transaction,
                    ReconciliationStatus.DUPLICATE,
                    null,
                    remarks));
        }
    }

    private ReconciliationDecision compare(
            Transaction bank,
            Transaction internal) {
        if (!equal(bank.getAccountNumber(), internal.getAccountNumber())
                || !equal(bank.getCurrency(), internal.getCurrency())) {
            return new ReconciliationDecision(
                    bank,
                    internal,
                    ReconciliationStatus.REVIEW_REQUIRED,
                    null,
                    "Reference matches but account number or currency differs");
        }

        if (bank.getAmount().compareTo(internal.getAmount()) != 0) {
            return new ReconciliationDecision(
                    bank,
                    internal,
                    ReconciliationStatus.AMOUNT_MISMATCH,
                    bank.getAmount().subtract(internal.getAmount()),
                    "Transaction amounts differ (bank minus internal)");
        }

        if (!bank.getTransactionDate().equals(internal.getTransactionDate())) {
            return new ReconciliationDecision(
                    bank,
                    internal,
                    ReconciliationStatus.DATE_MISMATCH,
                    null,
                    "Transaction dates differ");
        }

        return new ReconciliationDecision(
                bank,
                internal,
                ReconciliationStatus.MATCHED,
                BigDecimal.ZERO,
                "Reference, account, currency, amount, and date match");
    }

    private boolean equal(String left, String right) {
        return left == null ? right == null : left.equals(right);
    }

    private List<Transaction> ordered(List<Transaction> transactions) {
        return transactions.stream()
                .sorted(TRANSACTION_ORDER)
                .toList();
    }

    private static String idString(UUID id) {
        return id == null ? "" : id.toString();
    }
}
