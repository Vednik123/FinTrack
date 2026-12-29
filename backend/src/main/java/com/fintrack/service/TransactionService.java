
package com.fintrack.service;

import com.fintrack.dto.ParsedCsvTransaction;
import com.fintrack.dto.TransactionPageResponse;
import com.fintrack.dto.WorkspaceTransactionResponse;
import com.fintrack.entity.Transaction;
import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileStatus;
import com.fintrack.enums.JobStatus;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.enums.TransactionType;
import com.fintrack.exception.BadRequestException;
import com.fintrack.exception.ConflictException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.ReconciliationJobRepository;
import com.fintrack.repository.TransactionRepository;
import com.fintrack.repository.UploadedFileRepository;
import com.fintrack.util.Pagination;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.HashMap;
import java.util.Map;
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
    private final ReconciliationJobRepository jobRepository;
    private final com.fintrack.repository.ReconciliationResultRepository resultRepository;

    @Inject
    public TransactionService(
            TransactionRepository transactionRepository,
            UploadedFileRepository fileRepository,
            ReconciliationJobRepository jobRepository,
            com.fintrack.repository.ReconciliationResultRepository resultRepository) {
        this.transactionRepository = transactionRepository;
        this.fileRepository = fileRepository;
        this.jobRepository = jobRepository;
        this.resultRepository = resultRepository;
    }

    /**
     * Registers a normalized financial transaction.
     */
    @Transactional
    public Transaction createTransaction(
            UUID uploadedFileId,
            UUID ownerId,
            String transactionReference,
            String accountNumber,
            BigDecimal amount,
            String currency,
            LocalDate transactionDate,
            String description,
            TransactionType transactionType) {

        if (transactionReference == null || transactionReference.isBlank()) {
            throw new BadRequestException("Transaction reference is required");
        }
        if (transactionReference.length() > 100) {
            throw new BadRequestException(
                    "Transaction reference cannot exceed 100 characters");
        }
        if (amount == null || amount.compareTo(BigDecimal.ZERO) == 0) {
            throw new BadRequestException("Transaction amount cannot be zero or null");
        }
        if (amount.scale() > 4 || amount.precision() - amount.scale() > 15) {
            throw new BadRequestException(
                    "Transaction amount exceeds the supported precision or scale");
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

        UploadedFile uploadedFile =
                fileRepository.findByIdForUpdateAndOwner(uploadedFileId, ownerId);
        if (uploadedFile == null) {
            throw new ResourceNotFoundException("Uploaded file not found");
        }
        if (uploadedFile.getFileStatus() != FileStatus.UPLOADED) {
            throw new ConflictException(
                    "Transactions can only be added to uploaded files on queued jobs");
        }
        if (uploadedFile.getStorageKey() != null) {
            throw new ConflictException(
                    "CSV transactions must be created through file validation and import");
        }
        var job = jobRepository.findByIdForUpdateAndOwner(
                uploadedFile.getReconciliationJob().getId(), ownerId);
        if (job == null) {
            throw new ResourceNotFoundException("Reconciliation job not found");
        }
        if (job.getStatus() != JobStatus.QUEUED) {
            throw new ConflictException(
                    "Transactions can only be added to uploaded files on queued jobs");
        }

        if (!uploadedFile.getFileType().name().equals(transactionType.name())) {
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
     * Persists a complete validated CSV import within the caller's file transaction.
     *
     * @param uploadedFile source file and transaction-type association
     * @param rows validated parsed rows
     */
    @Transactional(Transactional.TxType.MANDATORY)
    public void importTransactions(
            UploadedFile uploadedFile,
            List<ParsedCsvTransaction> rows) {
        TransactionType transactionType =
                TransactionType.valueOf(uploadedFile.getFileType().name());

        for (ParsedCsvTransaction row : rows) {
            Transaction transaction = new Transaction();
            transaction.setTransactionReference(row.transactionReference());
            transaction.setAccountNumber(row.accountNumber());
            transaction.setAmount(row.amount());
            transaction.setCurrency(row.currency());
            transaction.setTransactionDate(row.transactionDate());
            transaction.setDescription(row.description());
            transaction.setTransactionType(transactionType);
            transaction.setUploadedFile(uploadedFile);
            transactionRepository.persist(transaction);
        }
        transactionRepository.flush();
    }

    /**
     * Retrieves a transaction using its UUID.
     */
    public Optional<Transaction> getTransactionById(
            UUID transactionId, UUID ownerId) {
        return transactionRepository.findByIdAndOwnerId(transactionId, ownerId);
    }

    /**
     * Retrieves all transactions belonging to an uploaded file.
     */
    public List<Transaction> getTransactionsByFileId(UUID fileId, UUID ownerId) {
        return getTransactionsByFileId(
                fileId, ownerId, null, new Pagination(0, 0, false));
    }

    public List<Transaction> getTransactionsByFileId(
            UUID fileId,
            UUID ownerId,
            TransactionType transactionType,
            Pagination pagination) {
        ensureFileExists(fileId, ownerId);
        if (transactionType == null) {
            return transactionRepository.findByUploadedFileId(fileId, pagination);
        }
        return transactionRepository.findByUploadedFileIdAndType(
                fileId, transactionType, pagination);
    }

    /**
     * Retrieves transactions belonging to a file and source type.
     */
    public List<Transaction> getTransactionsByFileIdAndType(
            UUID fileId, TransactionType transactionType, UUID ownerId) {
        return getTransactionsByFileId(
                fileId, ownerId, transactionType, new Pagination(0, 0, false));
    }

    public long countTransactionsByFileId(
            UUID fileId, TransactionType transactionType, UUID ownerId) {
        ensureFileExists(fileId, ownerId);
        return transactionType == null
                ? transactionRepository.countByUploadedFileId(fileId)
                : transactionRepository.countByUploadedFileIdAndType(
                        fileId, transactionType);
    }

    public TransactionPageResponse getWorkspaceTransactions(
            UUID ownerId,
            String search,
            TransactionType source,
            String status,
            LocalDate from,
            LocalDate to,
            String sort,
            boolean descending,
            Pagination pagination) {
        List<Transaction> transactions = transactionRepository.findWorkspacePage(
                ownerId,
                search,
                source,
                status,
                from,
                to,
                sort,
                descending,
                pagination.offset(),
                pagination.limit());
        long total = transactionRepository.countWorkspace(
                ownerId, search, source, status, from, to);

        Map<UUID, Object[]> resultByTransaction = new HashMap<>();
        List<UUID> ids = transactions.stream().map(Transaction::getId).toList();
        for (Object[] row : resultRepository.findStatusByTransactionIds(ids)) {
            if (row[0] != null) {
                resultByTransaction.put((UUID) row[0], row);
            }
            if (row[1] != null) {
                resultByTransaction.put((UUID) row[1], row);
            }
        }

        List<WorkspaceTransactionResponse> items = transactions.stream()
                .map(transaction -> {
                    Object[] result = resultByTransaction.get(transaction.getId());
                    String statusValue = result == null
                            ? "PENDING"
                            : ((ReconciliationStatus) result[2]).name();
                    UUID runId = result == null ? null : (UUID) result[3];
                    return new WorkspaceTransactionResponse(
                            transaction.getId(),
                            transaction.getTransactionReference(),
                            transaction.getAccountNumber(),
                            transaction.getTransactionType(),
                            transaction.getAmount(),
                            transaction.getCurrency(),
                            transaction.getTransactionDate(),
                            transaction.getDescription(),
                            statusValue,
                            runId);
                })
                .toList();
        return new TransactionPageResponse(items, total);
    }

    private void ensureFileExists(UUID fileId, UUID ownerId) {
        if (fileRepository.findByIdAndOwnerId(fileId, ownerId).isEmpty()) {
            throw new ResourceNotFoundException("Uploaded file not found");
        }
    }
}
