
package com.fintrack.service;

import com.fintrack.entity.ReconciliationJob;
import com.fintrack.enums.JobStatus;
import com.fintrack.exception.BadRequestException;
import com.fintrack.repository.ReconciliationJobRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Handles business logic related to reconciliation jobs.
 *
 * Coordinates job creation, retrieval, and status-based
 * operations using the reconciliation job repository.
 */
@ApplicationScoped
public class ReconciliationJobService {

    private final ReconciliationJobRepository jobRepository;

    @Inject
    public ReconciliationJobService(
            ReconciliationJobRepository jobRepository) {
        this.jobRepository = jobRepository;
    }

    /**
     * Creates a new reconciliation job with QUEUED status.
     */
    @Transactional
    public ReconciliationJob createJob(String jobName) {

        if (jobName == null || jobName.isBlank()) {
            throw new BadRequestException("Job name cannot be empty");
        }

        ReconciliationJob job = new ReconciliationJob();

        job.setJobName(jobName);
        job.setStatus(JobStatus.QUEUED);

        jobRepository.persist(job);

        return job;
    }

    /**
     * Retrieves a reconciliation job using its UUID.
     */
    public Optional<ReconciliationJob> getJobById(UUID jobId) {
        return jobRepository.findByIdOptional(jobId);
    }

    /**
     * Retrieves all reconciliation jobs.
     */
    public List<ReconciliationJob> getAllJobs() {
        return jobRepository.listAll();
    }

    /**
     * Retrieves reconciliation jobs having a particular status.
     */
    public List<ReconciliationJob> getJobsByStatus(JobStatus status) {
        return jobRepository.findByStatus(status);
    }
}
