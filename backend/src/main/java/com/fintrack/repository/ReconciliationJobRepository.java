package com.fintrack.repository;

import com.fintrack.entity.ReconciliationJob;
import com.fintrack.enums.JobStatus;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.UUID;

/**
 * Provides database operations and custom queries for reconciliation jobs.
 */
@ApplicationScoped
public class ReconciliationJobRepository
        implements PanacheRepositoryBase<ReconciliationJob, UUID> {

    public List<ReconciliationJob> findByStatus(JobStatus status) {
        return find("status = ?1 order by createdAt desc", status).list();
    }

    public List<ReconciliationJob> findByOwnerId(UUID ownerId) {
        return find("owner.id = ?1 order by createdAt desc", ownerId).list();
    }

    public List<ReconciliationJob> findByStatusAndOwnerId(
            JobStatus status, UUID ownerId) {
        return find(
                "status = ?1 and owner.id = ?2 order by createdAt desc",
                status,
                ownerId).list();
    }

    public ReconciliationJob findByIdAndOwnerId(UUID jobId, UUID ownerId) {
        return find("id = ?1 and owner.id = ?2", jobId, ownerId).firstResult();
    }

    public ReconciliationJob findByIdForUpdate(UUID jobId) {
        return findById(jobId, LockModeType.PESSIMISTIC_WRITE);
    }

    public ReconciliationJob findByIdForUpdateAndOwner(
            UUID jobId, UUID ownerId) {
        return find("id = ?1 and owner.id = ?2", jobId, ownerId)
                .withLock(LockModeType.PESSIMISTIC_WRITE)
                .firstResult();
    }
}