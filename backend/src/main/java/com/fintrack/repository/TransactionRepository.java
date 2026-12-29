package com.fintrack.repository;

import com.fintrack.entity.Transaction;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.enums.TransactionType;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import com.fintrack.util.Pagination;

import java.util.List;
import java.util.UUID;
import java.time.LocalDate;
import java.time.LocalDateTime;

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

    public java.util.Optional<Transaction> findByIdAndOwnerId(
            UUID transactionId, UUID ownerId) {
        return find(
                "id = ?1 and uploadedFile.reconciliationJob.owner.id = ?2",
                transactionId,
                ownerId).firstResultOptional();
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

    public long countByOwnerId(UUID ownerId) {
        return getEntityManager().createQuery(
                        "select count(transaction) from Transaction transaction "
                                + "where transaction.uploadedFile.reconciliationJob.owner.id = :ownerId",
                        Long.class)
                .setParameter("ownerId", ownerId)
                .getSingleResult();
    }

    public long countCreatedBetween(
            UUID ownerId, LocalDateTime start, LocalDateTime end) {
        return getEntityManager().createQuery(
                        "select count(transaction) from Transaction transaction "
                                + "where transaction.uploadedFile.reconciliationJob.owner.id = :ownerId "
                                + "and transaction.createdAt >= :start and transaction.createdAt < :end",
                        Long.class)
                .setParameter("ownerId", ownerId)
                .setParameter("start", start)
                .setParameter("end", end)
                .getSingleResult();
    }

    public List<Object[]> countActivityByTransactionDate(
            UUID ownerId, LocalDate startDate) {
        return getEntityManager().createNativeQuery(
                        "select t.transaction_date, t.transaction_type, count(*) "
                                + "from transactions t "
                                + "join uploaded_files f on f.id = t.uploaded_file_id "
                                + "join reconciliation_jobs j on j.id = f.reconciliation_job_id "
                                + "where j.owner_user_id = ?1 and t.transaction_date >= ?2 "
                                + "group by t.transaction_date, t.transaction_type "
                                + "order by t.transaction_date")
                .setParameter(1, ownerId)
                .setParameter(2, startDate)
                .getResultList();
    }

    public List<Transaction> findWorkspacePage(
            UUID ownerId,
            String search,
            TransactionType source,
            String status,
            LocalDate from,
            LocalDate to,
            String sort,
            boolean descending,
            int offset,
            int limit) {
        WorkspaceQuery query = workspaceQuery(
                ownerId, search, source, status, from, to, sort, descending, false);
        var typedQuery = getEntityManager().createQuery(query.query(), Transaction.class);
        query.parameters().forEach(typedQuery::setParameter);
        return typedQuery
                .setFirstResult(offset)
                .setMaxResults(limit)
                .getResultList();
    }

    public long countWorkspace(
            UUID ownerId,
            String search,
            TransactionType source,
            String status,
            LocalDate from,
            LocalDate to) {
        WorkspaceQuery query = workspaceQuery(
                ownerId, search, source, status, from, to, "date", true, true);
        var typedQuery = getEntityManager().createQuery(query.query(), Long.class);
        query.parameters().forEach(typedQuery::setParameter);
        return typedQuery.getSingleResult();
    }

    private WorkspaceQuery workspaceQuery(
            UUID ownerId,
            String search,
            TransactionType source,
            String status,
            LocalDate from,
            LocalDate to,
            String sort,
            boolean descending,
            boolean count) {
        StringBuilder query = new StringBuilder(count
                ? "select count(distinct transaction.id) "
                : "select distinct transaction ");
        query.append("from Transaction transaction ")
                .append("join transaction.uploadedFile uploadedFile ")
                .append("join uploadedFile.reconciliationJob job ")
                .append("left join ReconciliationResult result on ")
                .append("(result.bankTransaction.id = transaction.id ")
                .append("or result.internalTransaction.id = transaction.id) ")
                .append("where job.owner.id = :ownerId ");
        java.util.Map<String, Object> parameters = new java.util.HashMap<>();
        parameters.put("ownerId", ownerId);
        if (search != null && !search.isBlank()) {
            query.append("and (lower(transaction.transactionReference) like :search ")
                    .append("or lower(transaction.accountNumber) like :search) ");
            parameters.put("search", "%" + search.trim().toLowerCase(java.util.Locale.ROOT) + "%");
        }
        if (source != null) {
            query.append("and transaction.transactionType = :source ");
            parameters.put("source", source);
        }
        if (status != null) {
            if (status.equals("PENDING")) {
                query.append("and result.id is null ");
            } else {
                query.append("and result.status = :status ");
                parameters.put("status", ReconciliationStatus.valueOf(status));
            }
        }
        if (from != null) {
            query.append("and transaction.transactionDate >= :from ");
            parameters.put("from", from);
        }
        if (to != null) {
            query.append("and transaction.transactionDate <= :to ");
            parameters.put("to", to);
        }
        if (!count) {
            String orderBy = switch (sort) {
                case "amount" -> "transaction.amount";
                case "accountId" -> "transaction.accountNumber";
                case "id" -> "transaction.id";
                default -> "transaction.transactionDate";
            };
            query.append("order by ").append(orderBy)
                    .append(descending ? " desc" : " asc")
                    .append(", transaction.id");
        }
        return new WorkspaceQuery(query.toString(), parameters);
    }

    private record WorkspaceQuery(
            String query, java.util.Map<String, Object> parameters) {
    }
}