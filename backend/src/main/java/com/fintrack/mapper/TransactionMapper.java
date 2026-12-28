
package com.fintrack.mapper;

import com.fintrack.dto.TransactionResponse;
import com.fintrack.entity.Transaction;
import jakarta.enterprise.context.ApplicationScoped;

/**
 * Mapper responsible for converting Transaction entities
 * into TransactionResponse DTOs.
 */
@ApplicationScoped
public class TransactionMapper {

    public TransactionResponse toResponse(Transaction transaction) {

        if (transaction == null) {
            return null;
        }

        TransactionResponse response = new TransactionResponse();

        response.setId(transaction.getId());
        response.setTransactionReference(transaction.getTransactionReference());
        response.setAccountNumber(transaction.getAccountNumber());
        response.setAmount(transaction.getAmount());
        response.setCurrency(transaction.getCurrency());
        response.setTransactionDate(transaction.getTransactionDate());
        response.setDescription(transaction.getDescription());
        response.setTransactionType(transaction.getTransactionType());

        if (transaction.getUploadedFile() != null) {
            response.setUploadedFileId(transaction.getUploadedFile().getId());
        }

        response.setCreatedAt(transaction.getCreatedAt());

        return response;
    }
}
