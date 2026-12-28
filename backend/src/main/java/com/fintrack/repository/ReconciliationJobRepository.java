package com.fintrack.repository;

import com.fintrack.entity.ReconciliationJob;
import com.fintrack.enums.JobStatus;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

/**
 * Provides database operations and custom queries for reconciliation jobs.
 */
@ApplicationScoped
public class ReconciliationJobRepository
        implements PanacheRepositoryBase<ReconciliationJob, UUID> {

    public List<ReconciliationJob> findByStatus(JobStatus status) {
        return find("status", status).list();
    }
}