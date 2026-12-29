package com.fintrack.service;

import com.fintrack.dto.DiscrepancyResponse;
import com.fintrack.entity.ReconciliationResult;
import com.fintrack.enums.DiscrepancyStatus;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.exception.ConflictException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.ReconciliationResultRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Lists and persists review decisions for reconciliation discrepancies.
 */
@ApplicationScoped
public class DiscrepancyService {

    private final ReconciliationResultRepository resultRepository;

    @Inject
    public DiscrepancyService(
            ReconciliationResultRepository resultRepository) {
        this.resultRepository = resultRepository;
    }

    public List<DiscrepancyResponse> list(
            UUID ownerId,
            DiscrepancyStatus status,
            ReconciliationStatus type,
            String search) {
        String needle = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return resultRepository.findDiscrepanciesByOwnerId(ownerId).stream()
                .map(this::toResponse)
                .filter(item -> status == null || item.status() == status)
                .filter(item -> type == null || item.type() == type)
                .filter(item -> needle.isEmpty() || matches(item, needle))
                .toList();
    }

    @Transactional
    public DiscrepancyResponse update(
            UUID resultId,
            UUID ownerId,
            DiscrepancyStatus status,
            String resolutionNote) {
        ReconciliationResult result =
                resultRepository.findByIdAndOwnerId(resultId, ownerId);
        if (result == null) {
            throw new ResourceNotFoundException("Discrepancy not found");
        }
        if (result.getStatus() == ReconciliationStatus.MATCHED) {
            throw new ConflictException("Matched results cannot be resolved as discrepancies");
        }
        String note = resolutionNote == null ? null : resolutionNote.trim();
        if (status == DiscrepancyStatus.RESOLVED
                && (note == null || note.isEmpty())) {
            note = result.getResolutionNote();
        }
        result.setResolutionStatus(status);
        result.setResolutionNote(note);
        return toResponse(result);
    }

    private boolean matches(DiscrepancyResponse item, String needle) {
        return item.id().toString().toLowerCase(Locale.ROOT).contains(needle)
                || item.accountId().toLowerCase(Locale.ROOT).contains(needle)
                || (item.bankTransactionId() != null
                        && item.bankTransactionId().toLowerCase(Locale.ROOT).contains(needle))
                || (item.internalReferenceId() != null
                        && item.internalReferenceId().toLowerCase(Locale.ROOT).contains(needle));
    }

    private DiscrepancyResponse toResponse(ReconciliationResult result) {
        var bank = result.getBankTransaction();
        var internal = result.getInternalTransaction();
        String account = bank != null
                ? bank.getAccountNumber()
                : internal != null ? internal.getAccountNumber() : "";
        String currency = bank != null
                ? bank.getCurrency()
                : internal != null ? internal.getCurrency() : "";
        return new DiscrepancyResponse(
                result.getId(),
                result.getReconciliationJob().getId(),
                account,
                bank == null ? null : bank.getTransactionReference(),
                internal == null ? null : internal.getTransactionReference(),
                result.getStatus(),
                bank == null ? null : bank.getAmount(),
                internal == null ? null : internal.getAmount(),
                bank == null ? null : bank.getTransactionDate(),
                internal == null ? null : internal.getTransactionDate(),
                currency,
                result.getDifferenceAmount() == null
                        ? BigDecimal.ZERO
                        : result.getDifferenceAmount(),
                result.getResolutionStatus() == null
                        ? DiscrepancyStatus.OPEN
                        : result.getResolutionStatus(),
                result.getCreatedAt(),
                result.getResolutionNote());
    }
}
