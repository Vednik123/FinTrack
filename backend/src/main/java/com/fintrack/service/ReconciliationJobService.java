
package com.fintrack.service;

import com.fintrack.entity.ReconciliationJob;
import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileStatus;
import com.fintrack.enums.FileType;
import com.fintrack.enums.JobStatus;
import com.fintrack.exception.BadRequestException;
import com.fintrack.exception.ConflictException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.ReconciliationJobRepository;
import com.fintrack.repository.AppUserRepository;
import com.fintrack.repository.UploadedFileRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional.TxType;
import jakarta.transaction.Transactional;

import java.time.LocalDateTime;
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
    private final UploadedFileRepository fileRepository;
    private final AppUserRepository userRepository;

    @Inject
    public ReconciliationJobService(
            ReconciliationJobRepository jobRepository,
            UploadedFileRepository fileRepository,
            AppUserRepository userRepository) {
        this.jobRepository = jobRepository;
        this.fileRepository = fileRepository;
        this.userRepository = userRepository;
    }

    /**
     * Creates a new reconciliation job with QUEUED status.
     */
    @Transactional
    public ReconciliationJob createJob(String jobName, UUID ownerId) {

        if (jobName == null || jobName.isBlank()) {
            throw new BadRequestException("Job name cannot be empty");
        }

        ReconciliationJob job = new ReconciliationJob();

        job.setJobName(jobName);
        job.setStatus(JobStatus.QUEUED);
        job.setOwner(userRepository.findByIdOptional(ownerId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Authenticated account not found")));

        jobRepository.persist(job);

        return job;
    }

    /**
     * Retrieves a reconciliation job using its UUID.
     */
    public Optional<ReconciliationJob> getJobById(UUID jobId, UUID ownerId) {
        return Optional.ofNullable(jobRepository.findByIdAndOwnerId(jobId, ownerId));
    }

    /**
     * Retrieves all reconciliation jobs.
     */
    public List<ReconciliationJob> getAllJobs(UUID ownerId) {
        return jobRepository.findByOwnerId(ownerId);
    }

    /**
     * Retrieves reconciliation jobs having a particular status.
     */
    public List<ReconciliationJob> getJobsByStatus(
            JobStatus status, UUID ownerId) {
        return jobRepository.findByStatusAndOwnerId(status, ownerId);
    }

    /**
     * Locks a queued job, verifies that both source types have been imported,
     * and commits the PROCESSING transition before execution begins.
     */
    @Transactional
    public ReconciliationJob beginReconciliation(UUID jobId, UUID ownerId) {
        ReconciliationJob job =
                jobRepository.findByIdForUpdateAndOwner(jobId, ownerId);
        if (job == null) {
            throw new ResourceNotFoundException("Reconciliation job not found");
        }
        if (job.getStatus() != JobStatus.QUEUED) {
            throw new ConflictException("Only queued jobs can be started");
        }

        List<UploadedFile> files = fileRepository.findByJobId(jobId);
        boolean hasProcessedBank = files.stream().anyMatch(file ->
                file.getFileType() == FileType.BANK
                        && file.getFileStatus() == FileStatus.PROCESSED);
        boolean hasProcessedInternal = files.stream().anyMatch(file ->
                file.getFileType() == FileType.INTERNAL
                        && file.getFileStatus() == FileStatus.PROCESSED);
        boolean hasPendingFiles = files.stream()
                .filter(file -> file.getStorageKey() != null)
                .anyMatch(file ->
                        file.getFileStatus() == FileStatus.UPLOADED
                                || file.getFileStatus() == FileStatus.VALIDATING
                                || file.getFileStatus() == FileStatus.VALIDATED
                                || file.getFileStatus() == FileStatus.PROCESSING);

        if (!hasProcessedBank || !hasProcessedInternal) {
            throw new ConflictException(
                    "A processed BANK file and a processed INTERNAL file are required");
        }
        if (hasPendingFiles) {
            throw new ConflictException(
                    "All uploaded files must be validated and imported before reconciliation");
        }

        job.setStatus(JobStatus.PROCESSING);
        job.setStartedAt(LocalDateTime.now());
        return job;
    }

    /**
     * Records a generic failure in an independent transaction after execution rollback.
     */
    @Transactional(TxType.REQUIRES_NEW)
    public void markReconciliationFailed(UUID jobId, UUID ownerId) {
        ReconciliationJob job =
                jobRepository.findByIdForUpdateAndOwner(jobId, ownerId);
        if (job == null || job.getStatus() != JobStatus.PROCESSING) {
            return;
        }
        job.setStatus(JobStatus.FAILED);
        job.setErrorMessage("Reconciliation processing failed");
        job.setCompletedAt(LocalDateTime.now());
    }
}
