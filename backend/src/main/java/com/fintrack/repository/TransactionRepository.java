package com.fintrack.repository;

import com.fintrack.entity.Transaction;
import com.fintrack.enums.TransactionType;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

/**
 * Provides database operations and custom queries for financial transactions.
 */
@ApplicationScoped
public class TransactionRepository
        implements PanacheRepositoryBase<Transaction, UUID> {

    public List<Transaction> findByUploadedFileId(UUID uploadedFileId) {
        return find("uploadedFile.id", uploadedFileId).list();
    }

    public List<Transaction> findByUploadedFileIdAndType(
            UUID uploadedFileId, TransactionType transactionType) {

        return find("uploadedFile.id = ?1 and transactionType = ?2",
                uploadedFileId, transactionType).list();
    }
}