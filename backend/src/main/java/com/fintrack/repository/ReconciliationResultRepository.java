package com.fintrack.repository;

import com.fintrack.entity.ReconciliationResult;
import com.fintrack.enums.ReconciliationStatus;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import com.fintrack.util.Pagination;

import java.util.List;
import java.util.EnumMap;
import java.util.Map;
import java.util.UUID;

/**
 * Provides database operations and custom queries for reconciliation results.
 */
@ApplicationScoped
public class ReconciliationResultRepository
        implements PanacheRepositoryBase<ReconciliationResult, UUID> {

    public List<ReconciliationResult> findByJobId(UUID jobId) {
        return findByJobId(jobId, null, new Pagination(0, 0, false));
    }

    public List<ReconciliationResult> findByJobId(
            UUID jobId,
            ReconciliationStatus status,
            Pagination pagination) {
        String statusFilter = status == null ? "" : " and result.status = ?2";
        String query = "select distinct result from ReconciliationResult result "
                + "left join fetch result.bankTransaction bank "
                + "left join fetch bank.uploadedFile "
                + "left join fetch result.internalTransaction internal "
                + "left join fetch internal.uploadedFile "
                + "where result.reconciliationJob.id = ?1"
                + statusFilter
                + " order by result.createdAt, result.id";
        var panacheQuery = status == null
                ? find(query, jobId)
                : find(query, jobId, status);
        return pagination.apply(panacheQuery).list();
    }

    public List<ReconciliationResult> findByJobIdAndStatus(
            UUID jobId, ReconciliationStatus status) {
        return findByJobId(jobId, status, new Pagination(0, 0, false));
    }

    public void persistAll(List<ReconciliationResult> results) {
        results.forEach(this::persist);
    }

    public List<ReconciliationResult> findDiscrepanciesByOwnerId(UUID ownerId) {
        return find(
                "select distinct result from ReconciliationResult result "
                        + "join fetch result.reconciliationJob job "
                        + "left join fetch result.bankTransaction bank "
                        + "left join fetch result.internalTransaction internal "
                        + "where job.owner.id = ?1 and result.status <> ?2 "
                        + "order by result.createdAt desc, result.id",
                ownerId,
                ReconciliationStatus.MATCHED).list();
    }

    public ReconciliationResult findByIdAndOwnerId(
            UUID resultId, UUID ownerId) {
        return find(
                "select distinct result from ReconciliationResult result "
                        + "join fetch result.reconciliationJob job "
                        + "left join fetch result.bankTransaction "
                        + "left join fetch result.internalTransaction "
                        + "where result.id = ?1 and job.owner.id = ?2 "
                        + "and result.status <> ?3",
                resultId,
                ownerId,
                ReconciliationStatus.MATCHED).firstResult();
    }

    public long countByJobIdAndStatus(UUID jobId, ReconciliationStatus status) {
        return count("reconciliationJob.id = ?1 and status = ?2", jobId, status);
    }

    public long countByJobId(UUID jobId, ReconciliationStatus status) {
        if (status == null) {
            return count("reconciliationJob.id", jobId);
        }
        return countByJobIdAndStatus(jobId, status);
    }

    public Map<ReconciliationStatus, Long> countStatusesByJobId(UUID jobId) {
        List<Object[]> rows = getEntityManager().createQuery(
                        "select result.status, count(result) "
                                + "from ReconciliationResult result "
                                + "where result.reconciliationJob.id = :jobId "
                                + "group by result.status",
                        Object[].class)
                .setParameter("jobId", jobId)
                .getResultList();
        Map<ReconciliationStatus, Long> counts =
                new EnumMap<>(ReconciliationStatus.class);
        for (ReconciliationStatus status : ReconciliationStatus.values()) {
            counts.put(status, 0L);
        }
        for (Object[] row : rows) {
            counts.put(
                    (ReconciliationStatus) row[0],
                    (Long) row[1]);
        }
        return counts;
    }

    public Map<ReconciliationStatus, Long> countStatusesByOwnerId(UUID ownerId) {
        List<Object[]> rows = getEntityManager().createQuery(
                        "select result.status, count(result) "
                                + "from ReconciliationResult result "
                                + "where result.reconciliationJob.owner.id = :ownerId "
                                + "group by result.status",
                        Object[].class)
                .setParameter("ownerId", ownerId)
                .getResultList();
        Map<ReconciliationStatus, Long> counts =
                new EnumMap<>(ReconciliationStatus.class);
        for (ReconciliationStatus status : ReconciliationStatus.values()) {
            counts.put(status, 0L);
        }
        for (Object[] row : rows) {
            counts.put(
                    (ReconciliationStatus) row[0],
                    (Long) row[1]);
        }
        return counts;
    }

    public List<Object[]> findStatusByTransactionIds(
            List<UUID> transactionIds) {
        if (transactionIds.isEmpty()) {
            return List.of();
        }
        return getEntityManager().createQuery(
                        "select result.bankTransaction.id, result.internalTransaction.id, "
                                + "result.status, result.reconciliationJob.id "
                                + "from ReconciliationResult result "
                                + "where result.bankTransaction.id in :transactionIds "
                                + "or result.internalTransaction.id in :transactionIds",
                        Object[].class)
                .setParameter("transactionIds", transactionIds)
                .getResultList();
    }
}