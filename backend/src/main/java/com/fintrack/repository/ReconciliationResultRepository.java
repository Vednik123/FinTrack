package com.fintrack.repository;

import com.fintrack.entity.ReconciliationResult;
import com.fintrack.enums.ReconciliationStatus;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

/**
 * Provides database operations and custom queries for reconciliation results.
 */
@ApplicationScoped
public class ReconciliationResultRepository
        implements PanacheRepositoryBase<ReconciliationResult, UUID> {

    public List<ReconciliationResult> findByJobId(UUID jobId) {
        return find("reconciliationJob.id", jobId).list();
    }

    public List<ReconciliationResult> findByJobIdAndStatus(
            UUID jobId, ReconciliationStatus status) {

        return find("reconciliationJob.id = ?1 and status = ?2",
                jobId, status).list();
    }
}