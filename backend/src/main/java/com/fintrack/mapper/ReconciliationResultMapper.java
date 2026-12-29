
package com.fintrack.mapper;

import com.fintrack.dto.ReconciliationResultResponse;
import com.fintrack.entity.ReconciliationResult;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * Mapper responsible for converting ReconciliationResult entities
 * into ReconciliationResultResponse DTOs.
 * Uses TransactionMapper to convert associated transactions.
 */
@ApplicationScoped
public class ReconciliationResultMapper {

    private final TransactionMapper transactionMapper;

    @Inject
    public ReconciliationResultMapper(TransactionMapper transactionMapper) {
        this.transactionMapper = transactionMapper;
    }

    public ReconciliationResultResponse toResponse(ReconciliationResult result) {

        if (result == null) {
            return null;
        }

        ReconciliationResultResponse response =
                new ReconciliationResultResponse();

        response.setId(result.getId());

        if (result.getReconciliationJob() != null) {
            response.setJobId(result.getReconciliationJob().getId());
        }

        response.setBankTransaction(
                transactionMapper.toResponse(result.getBankTransaction())
        );

        response.setInternalTransaction(
                transactionMapper.toResponse(result.getInternalTransaction())
        );

        response.setStatus(result.getStatus());
        response.setDifferenceAmount(result.getDifferenceAmount());
        response.setRemarks(result.getRemarks());
        response.setResolutionStatus(result.getResolutionStatus());
        response.setResolutionNote(result.getResolutionNote());
        response.setCreatedAt(result.getCreatedAt());

        return response;
    }
}
