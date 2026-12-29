package com.fintrack.service;

import com.fintrack.dto.SettingsRequest;
import com.fintrack.entity.Transaction;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.exception.BadRequestException;

import jakarta.enterprise.context.ApplicationScoped;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

/**
 * Deterministically compares bank and internal transactions without persistence.
 *
 * Matching priority is: duplicate-reference detection; exact selected
 * business-field matches; then unique reference and mismatch candidates.
 * References are useful evidence, but are not required to identify otherwise
 * unambiguous transactions.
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
     * Creates one decision per input transaction and pairs only unambiguous
     * counterpart candidates.
     *
     * @param bankTransactions transactions imported from BANK files
     * @param internalTransactions transactions imported from INTERNAL files
     * @return stable reconciliation decisions
     */
    public List<ReconciliationDecision> reconcile(
            List<Transaction> bankTransactions,
            List<Transaction> internalTransactions) {
        return reconcile(
                bankTransactions,
                internalTransactions,
                new SettingsRequest.Reconciliation(
                        new SettingsRequest.Criteria(true, true, true, true),
                        0,
                        BigDecimal.ZERO));
    }

    public List<ReconciliationDecision> reconcile(
            List<Transaction> bankTransactions,
            List<Transaction> internalTransactions,
            SettingsRequest.Reconciliation options) {
        validateOptions(options);
        List<Transaction> orderedBank = ordered(bankTransactions);
        List<Transaction> orderedInternal = ordered(internalTransactions);
        Map<String, List<Transaction>> bankByReference =
                groupByReference(orderedBank);
        Map<String, List<Transaction>> internalByReference =
                groupByReference(orderedInternal);
        TreeSet<String> references = new TreeSet<>();
        references.addAll(bankByReference.keySet());
        references.addAll(internalByReference.keySet());

        List<ReconciliationDecision> decisions = new ArrayList<>();
        Set<Transaction> consumedBank = identitySet();
        Set<Transaction> consumedInternal = identitySet();

        for (String reference : references) {
            List<Transaction> bank = bankByReference.getOrDefault(reference, List.of());
            List<Transaction> internal =
                    internalByReference.getOrDefault(reference, List.of());

            if (bank.size() > 1 || internal.size() > 1) {
                appendDuplicates(
                        bank,
                        internal,
                        decisions,
                        "Reference occurs more than once; records were not auto-matched");
                consumedBank.addAll(bank);
                consumedInternal.addAll(internal);
            }
        }

        List<Transaction> remainingBank = new ArrayList<>();
        for (Transaction transaction : orderedBank) {
            if (!consumedBank.contains(transaction)) {
                remainingBank.add(transaction);
            }
        }
        List<Transaction> remainingInternal = new ArrayList<>();
        for (Transaction transaction : orderedInternal) {
            if (!consumedInternal.contains(transaction)) {
                remainingInternal.add(transaction);
            }
        }

        resolveCandidates(
                remainingBank,
                remainingInternal,
                options,
                CandidateKind.EXACT,
                decisions);

        Set<Transaction> availableBank = identitySet();
        availableBank.addAll(remainingBank);
        Set<Transaction> availableInternal = identitySet();
        availableInternal.addAll(remainingInternal);
        for (String reference : references) {
            List<Transaction> bank = bankByReference.getOrDefault(reference, List.of());
            List<Transaction> internal =
                    internalByReference.getOrDefault(reference, List.of());
            if (bank.size() == 1 && internal.size() == 1) {
                Transaction bankTransaction = bank.getFirst();
                Transaction internalTransaction = internal.getFirst();
                if (availableBank.contains(bankTransaction)
                        && availableInternal.contains(internalTransaction)) {
                    availableBank.remove(bankTransaction);
                    availableInternal.remove(internalTransaction);
                    decisions.add(compareByReference(
                            bankTransaction, internalTransaction, options));
                    consumedBank.add(bankTransaction);
                    consumedInternal.add(internalTransaction);
                }
            }
        }
        remainingBank.removeIf(consumedBank::contains);
        remainingInternal.removeIf(consumedInternal::contains);

        resolveCandidates(
                remainingBank,
                remainingInternal,
                options,
                CandidateKind.AMOUNT_MISMATCH,
                decisions);
        resolveCandidates(
                remainingBank,
                remainingInternal,
                options,
                CandidateKind.DATE_MISMATCH,
                decisions);
        resolveCandidates(
                remainingBank,
                remainingInternal,
                options,
                CandidateKind.MULTIPLE_MISMATCHES,
                decisions);

        for (Transaction transaction : remainingBank) {
            decisions.add(new ReconciliationDecision(
                    transaction,
                    null,
                    ReconciliationStatus.MISSING_IN_INTERNAL,
                    null,
                    "No internal transaction matches the selected business criteria"));
        }
        for (Transaction transaction : remainingInternal) {
            decisions.add(new ReconciliationDecision(
                    null,
                    transaction,
                    ReconciliationStatus.MISSING_IN_BANK,
                    null,
                    "No bank transaction matches the selected business criteria"));
        }

        return List.copyOf(decisions);
    }

    public void validateOptions(SettingsRequest.Reconciliation options) {
        if (options == null
                || options.criteria() == null
                || (!options.criteria().accountId()
                        && !options.criteria().amount()
                        && !options.criteria().currency()
                        && !options.criteria().date())) {
            throw new BadRequestException(
                    "At least one reconciliation matching criterion must be selected");
        }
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

    private void appendDuplicates(
            List<Transaction> bank,
            List<Transaction> internal,
            List<ReconciliationDecision> decisions,
            String remarks) {
        for (Transaction transaction : ordered(bank)) {
            decisions.add(new ReconciliationDecision(
                    transaction,
                    null,
                    ReconciliationStatus.DUPLICATE,
                    null,
                    remarks));
        }
        for (Transaction transaction : ordered(internal)) {
            decisions.add(new ReconciliationDecision(
                    null,
                    transaction,
                    ReconciliationStatus.DUPLICATE,
                    null,
                    remarks));
        }
    }

    private ReconciliationDecision compareByReference(
            Transaction bank,
            Transaction internal,
            SettingsRequest.Reconciliation options) {
        SettingsRequest.Criteria criteria = options.criteria();
        if ((criteria.accountId()
                    && !equal(bank.getAccountNumber(), internal.getAccountNumber()))
                || (criteria.currency()
                    && !equal(bank.getCurrency(), internal.getCurrency()))) {
            return new ReconciliationDecision(
                    bank,
                    internal,
                    ReconciliationStatus.REVIEW_REQUIRED,
                    null,
                    "Reference matches but a selected account or currency criterion differs");
        }

        BigDecimal difference = bank.getAmount().subtract(internal.getAmount());
        if (criteria.amount()
                && difference.abs().compareTo(options.amountTolerance()) > 0) {
            return new ReconciliationDecision(
                    bank,
                    internal,
                    ReconciliationStatus.AMOUNT_MISMATCH,
                    difference,
                    "Transaction amounts differ (bank minus internal)");
        }

        long dateDifference = Math.abs(ChronoUnit.DAYS.between(
                bank.getTransactionDate(), internal.getTransactionDate()));
        if (criteria.date() && dateDifference > options.dateToleranceDays()) {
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
                "Transactions match the selected reconciliation criteria");
    }

    private void resolveCandidates(
            List<Transaction> bank,
            List<Transaction> internal,
            SettingsRequest.Reconciliation options,
            CandidateKind kind,
            List<ReconciliationDecision> decisions) {
        Map<Transaction, List<ReconciliationDecision>> byBank =
                new IdentityHashMap<>();
        Map<Transaction, List<ReconciliationDecision>> byInternal =
                new IdentityHashMap<>();
        Map<CandidateGroupKey, List<Transaction>> internalByGroup = new HashMap<>();
        for (Transaction transaction : internal) {
            internalByGroup.computeIfAbsent(
                            candidateGroupKey(transaction, options, kind),
                            ignored -> new ArrayList<>())
                    .add(transaction);
        }
        if (candidateGroupsAreComplete(options, kind)) {
            resolveCompleteCandidateGroups(
                    bank,
                    internal,
                    internalByGroup,
                    options,
                    kind,
                    decisions);
            return;
        }

        for (Transaction bankTransaction : bank) {
            List<Transaction> possibleInternal = internalByGroup.get(
                    candidateGroupKey(bankTransaction, options, kind));
            if (possibleInternal == null) {
                continue;
            }
            for (Transaction internalTransaction : possibleInternal) {
                ReconciliationDecision candidate = candidateFor(
                        bankTransaction,
                        internalTransaction,
                        options,
                        kind);
                if (candidate != null) {
                    byBank.computeIfAbsent(
                                    bankTransaction, ignored -> new ArrayList<>())
                            .add(candidate);
                    byInternal.computeIfAbsent(
                                    internalTransaction, ignored -> new ArrayList<>())
                            .add(candidate);
                }
            }
        }
        if (byBank.isEmpty()) {
            return;
        }

        Set<Transaction> visitedBank = identitySet();
        Set<Transaction> visitedInternal = identitySet();
        for (Transaction bankTransaction : bank) {
            if (!byBank.containsKey(bankTransaction)
                    || visitedBank.contains(bankTransaction)) {
                continue;
            }

            Set<Transaction> componentBank = identitySet();
            Set<Transaction> componentInternal = identitySet();
            ArrayDeque<Transaction> pendingBank = new ArrayDeque<>();
            ArrayDeque<Transaction> pendingInternal = new ArrayDeque<>();
            componentBank.add(bankTransaction);
            pendingBank.add(bankTransaction);

            while (!pendingBank.isEmpty() || !pendingInternal.isEmpty()) {
                while (!pendingBank.isEmpty()) {
                    Transaction current = pendingBank.removeFirst();
                    for (ReconciliationDecision candidate : byBank.get(current)) {
                        Transaction counterpart = candidate.internalTransaction();
                        if (componentInternal.add(counterpart)) {
                            pendingInternal.addLast(counterpart);
                        }
                    }
                }
                while (!pendingInternal.isEmpty()) {
                    Transaction current = pendingInternal.removeFirst();
                    for (ReconciliationDecision candidate : byInternal.get(current)) {
                        Transaction counterpart = candidate.bankTransaction();
                        if (componentBank.add(counterpart)) {
                            pendingBank.addLast(counterpart);
                        }
                    }
                }
            }

            visitedBank.addAll(componentBank);
            visitedInternal.addAll(componentInternal);
            if (componentBank.size() == 1 && componentInternal.size() == 1) {
                decisions.add(byBank.get(componentBank.iterator().next()).getFirst());
            } else {
                appendDuplicates(
                        new ArrayList<>(componentBank),
                        new ArrayList<>(componentInternal),
                        decisions,
                        "Selected business fields identify multiple possible counterparts; "
                                + "records were not auto-matched");
            }
        }

        bank.removeIf(byBank::containsKey);
        internal.removeIf(byInternal::containsKey);
    }

    private boolean candidateGroupsAreComplete(
            SettingsRequest.Reconciliation options,
            CandidateKind kind) {
        SettingsRequest.Criteria criteria = options.criteria();
        return switch (kind) {
            case EXACT -> (!criteria.amount()
                            || options.amountTolerance().signum() == 0)
                    && (!criteria.date() || options.dateToleranceDays() == 0);
            case AMOUNT_MISMATCH -> !criteria.date()
                    || options.dateToleranceDays() == 0;
            case DATE_MISMATCH -> !criteria.amount()
                    || options.amountTolerance().signum() == 0;
            case MULTIPLE_MISMATCHES -> criteria.amount() && criteria.date();
        };
    }

    private void resolveCompleteCandidateGroups(
            List<Transaction> bank,
            List<Transaction> internal,
            Map<CandidateGroupKey, List<Transaction>> internalByGroup,
            SettingsRequest.Reconciliation options,
            CandidateKind kind,
            List<ReconciliationDecision> decisions) {
        Map<CandidateGroupKey, List<Transaction>> bankByGroup = new LinkedHashMap<>();
        for (Transaction transaction : bank) {
            bankByGroup.computeIfAbsent(
                            candidateGroupKey(transaction, options, kind),
                            ignored -> new ArrayList<>())
                    .add(transaction);
        }

        Set<Transaction> consumedBank = identitySet();
        Set<Transaction> consumedInternal = identitySet();
        for (Map.Entry<CandidateGroupKey, List<Transaction>> entry
                : bankByGroup.entrySet()) {
            List<Transaction> groupBank = entry.getValue();
            List<Transaction> groupInternal = internalByGroup.get(entry.getKey());
            if (groupInternal == null || groupInternal.isEmpty()) {
                continue;
            }

            ReconciliationDecision candidate = candidateFor(
                    groupBank.getFirst(),
                    groupInternal.getFirst(),
                    options,
                    kind);
            if (candidate == null) {
                continue;
            }
            if (groupBank.size() == 1 && groupInternal.size() == 1) {
                decisions.add(candidate);
            } else {
                appendDuplicates(
                        groupBank,
                        groupInternal,
                        decisions,
                        "Selected business fields identify multiple possible counterparts; "
                                + "records were not auto-matched");
            }
            consumedBank.addAll(groupBank);
            consumedInternal.addAll(groupInternal);
        }

        bank.removeIf(consumedBank::contains);
        internal.removeIf(consumedInternal::contains);
    }

    private CandidateGroupKey candidateGroupKey(
            Transaction transaction,
            SettingsRequest.Reconciliation options,
            CandidateKind kind) {
        SettingsRequest.Criteria criteria = options.criteria();
        boolean compareAmountExactly = criteria.amount()
                && options.amountTolerance().signum() == 0
                && (kind == CandidateKind.EXACT
                        || kind == CandidateKind.DATE_MISMATCH);
        boolean compareDateExactly = criteria.date()
                && options.dateToleranceDays() == 0
                && (kind == CandidateKind.EXACT
                        || kind == CandidateKind.AMOUNT_MISMATCH);

        return new CandidateGroupKey(
                criteria.accountId() ? transaction.getAccountNumber() : null,
                criteria.currency() ? transaction.getCurrency() : null,
                compareAmountExactly
                        ? transaction.getAmount().stripTrailingZeros()
                        : null,
                compareDateExactly ? transaction.getTransactionDate() : null);
    }

    private ReconciliationDecision candidateFor(
            Transaction bank,
            Transaction internal,
            SettingsRequest.Reconciliation options,
            CandidateKind kind) {
        SettingsRequest.Criteria criteria = options.criteria();
        if ((criteria.accountId()
                    && !equal(bank.getAccountNumber(), internal.getAccountNumber()))
                || (criteria.currency()
                    && !equal(bank.getCurrency(), internal.getCurrency()))) {
            return null;
        }

        BigDecimal difference = bank.getAmount().subtract(internal.getAmount());
        boolean amountMismatch = criteria.amount()
                && difference.abs().compareTo(options.amountTolerance()) > 0;
        long dateDifference = Math.abs(ChronoUnit.DAYS.between(
                bank.getTransactionDate(), internal.getTransactionDate()));
        boolean dateMismatch = criteria.date()
                && dateDifference > options.dateToleranceDays();

        ReconciliationStatus status;
        String remarks;
        switch (kind) {
            case EXACT -> {
                if (amountMismatch || dateMismatch) {
                    return null;
                }
                status = ReconciliationStatus.MATCHED;
                remarks = "Transactions match the selected business criteria";
            }
            case AMOUNT_MISMATCH -> {
                if (!amountMismatch || dateMismatch) {
                    return null;
                }
                status = ReconciliationStatus.AMOUNT_MISMATCH;
                remarks = "Transaction amounts differ (bank minus internal)";
            }
            case DATE_MISMATCH -> {
                if (amountMismatch || !dateMismatch) {
                    return null;
                }
                status = ReconciliationStatus.DATE_MISMATCH;
                remarks = "Transaction dates differ";
            }
            case MULTIPLE_MISMATCHES -> {
                if (!amountMismatch || !dateMismatch) {
                    return null;
                }
                status = ReconciliationStatus.REVIEW_REQUIRED;
                remarks = "Both amount and date differ; manual review is required";
            }
            default -> throw new IllegalStateException(
                    "Unsupported reconciliation candidate kind");
        }

        return new ReconciliationDecision(
                bank,
                internal,
                status,
                status == ReconciliationStatus.AMOUNT_MISMATCH
                        ? difference
                        : null,
                remarks);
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

    private Set<Transaction> identitySet() {
        return Collections.newSetFromMap(new IdentityHashMap<>());
    }

    /**
     * Groups transaction records by exact dimensions for a candidate pass.
     *
     * @param accountNumber account dimension, or {@code null} when not selected
     * @param currency currency dimension, or {@code null} when not selected
     * @param amount amount dimension when exact for the pass
     * @param transactionDate date dimension when exact for the pass
     */
    private record CandidateGroupKey(
            String accountNumber,
            String currency,
            BigDecimal amount,
            LocalDate transactionDate) {
    }

    /**
     * Selects the candidate relationship considered in one matching pass.
     */
    private enum CandidateKind {
        EXACT,
        AMOUNT_MISMATCH,
        DATE_MISMATCH,
        MULTIPLE_MISMATCHES
    }
}
