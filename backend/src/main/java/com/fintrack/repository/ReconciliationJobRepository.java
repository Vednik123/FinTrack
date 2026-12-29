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

    public ReconciliationJob findByIdForUpdate(UUID jobId) {
        return findById(jobId, LockModeType.PESSIMISTIC_WRITE);
    }
}