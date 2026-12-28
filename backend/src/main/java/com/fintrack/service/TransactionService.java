
package com.fintrack.service;

import com.fintrack.entity.Transaction;
import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.TransactionType;
import com.fintrack.exception.BadRequestException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.TransactionRepository;
import com.fintrack.repository.UploadedFileRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Handles business logic related to financial transactions.
 *
 * Registers normalized transactions, associates them with
 * uploaded files, and retrieves transactions for reconciliation.
 */
@ApplicationScoped
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final UploadedFileRepository fileRepository;

    @Inject
    public TransactionService(
            TransactionRepository transactionRepository,
            UploadedFileRepository fileRepository) {
        this.transactionRepository = transactionRepository;
        this.fileRepository = fileRepository;
    }

    /**
     * Registers a normalized financial transaction.
     */
    @Transactional
    public Transaction createTransaction(
            UUID uploadedFileId,
            String transactionReference,
            String accountNumber,
            BigDecimal amount,
            String currency,
            LocalDate transactionDate,
            String description,
            TransactionType transactionType) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) == 0) {
            throw new BadRequestException("Transaction amount cannot be zero or null");
        }

        if (accountNumber == null || accountNumber.isBlank()) {
            throw new BadRequestException("Account number is required");
        }

        if (currency == null || !currency.matches("[A-Z]{3}")) {
            throw new BadRequestException("Currency must be a valid 3-letter uppercase code");
        }

        if (transactionDate == null) {
            throw new BadRequestException("Transaction date is required");
        }

        if (transactionType == null) {
            throw new BadRequestException("Transaction type is required");
        }

        UploadedFile uploadedFile = fileRepository.findByIdOptional(uploadedFileId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Uploaded file not found"));

        if (uploadedFile.getFileType().name().equals(transactionType.name()) == false) {
            throw new BadRequestException(
                    "Transaction type does not match uploaded file type");
        }

        Transaction transaction = new Transaction();

        transaction.setTransactionReference(transactionReference);
        transaction.setAccountNumber(accountNumber);
        transaction.setAmount(amount);
        transaction.setCurrency(currency);
        transaction.setTransactionDate(transactionDate);
        transaction.setDescription(description);
        transaction.setTransactionType(transactionType);
        transaction.setUploadedFile(uploadedFile);

        transactionRepository.persist(transaction);

        return transaction;
    }

    /**
     * Retrieves a transaction using its UUID.
     */
    public Optional<Transaction> getTransactionById(UUID transactionId) {
        return transactionRepository.findByIdOptional(transactionId);
    }

    /**
     * Retrieves all transactions belonging to an uploaded file.
     */
    public List<Transaction> getTransactionsByFileId(UUID fileId) {
        return transactionRepository.findByUploadedFileId(fileId);
    }

    /**
     * Retrieves transactions belonging to a file and source type.
     */
    public List<Transaction> getTransactionsByFileIdAndType(
            UUID fileId, TransactionType transactionType) {
        return transactionRepository.findByUploadedFileIdAndType(
                fileId, transactionType);
    }
}
