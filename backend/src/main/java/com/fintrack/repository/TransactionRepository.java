package com.fintrack.repository;

import com.fintrack.entity.Transaction;
import com.fintrack.enums.TransactionType;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import com.fintrack.util.Pagination;

import java.util.List;
import java.util.UUID;

/**
 * Provides database operations and custom queries for financial transactions.
 */
@ApplicationScoped
public class TransactionRepository
        implements PanacheRepositoryBase<Transaction, UUID> {

    public List<Transaction> findByUploadedFileId(UUID uploadedFileId) {
        return findByUploadedFileId(uploadedFileId, new Pagination(0, 0, false));
    }

    public List<Transaction> findByUploadedFileId(
            UUID uploadedFileId, Pagination pagination) {
        return pagination.apply(find(
                "select transaction from Transaction transaction "
                        + "join fetch transaction.uploadedFile "
                        + "where transaction.uploadedFile.id = ?1 "
                        + "order by transaction.transactionReference, transaction.id",
                uploadedFileId)).list();
    }

    public List<Transaction> findByUploadedFileIdAndType(
            UUID uploadedFileId, TransactionType transactionType) {
        return findByUploadedFileIdAndType(
                uploadedFileId,
                transactionType,
                new Pagination(0, 0, false));
    }

    public List<Transaction> findByUploadedFileIdAndType(
            UUID uploadedFileId,
            TransactionType transactionType,
            Pagination pagination) {
        return pagination.apply(find(
                "select transaction from Transaction transaction "
                        + "join fetch transaction.uploadedFile "
                        + "where transaction.uploadedFile.id = ?1 "
                        + "and transaction.transactionType = ?2 "
                        + "order by transaction.transactionReference, transaction.id",
                uploadedFileId,
                transactionType)).list();
    }

    public List<Transaction> findByJobIdAndType(
            UUID jobId, TransactionType transactionType) {
        return find(
                "uploadedFile.reconciliationJob.id = ?1 and transactionType = ?2 "
                        + "order by transactionReference, id",
                jobId,
                transactionType)
                .list();
    }

    public long countByUploadedFileId(UUID uploadedFileId) {
        return count("uploadedFile.id", uploadedFileId);
    }

    public long countByUploadedFileIdAndType(
            UUID uploadedFileId, TransactionType transactionType) {
        return count(
                "uploadedFile.id = ?1 and transactionType = ?2",
                uploadedFileId,
                transactionType);
    }
}