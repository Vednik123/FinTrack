package com.fintrack.service;

import com.fintrack.dto.SettingsRequest;
import com.fintrack.entity.ReconciliationJob;
import com.fintrack.entity.ReconciliationResult;
import com.fintrack.entity.Transaction;
import com.fintrack.enums.JobStatus;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.enums.TransactionType;
import com.fintrack.exception.ConflictException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.ReconciliationJobRepository;
import com.fintrack.repository.ReconciliationResultRepository;
import com.fintrack.repository.TransactionRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Executes reconciliation and persists all results and statistics atomically.
 */
@ApplicationScoped
public class ReconciliationExecutionService {

    private final ReconciliationJobRepository jobRepository;
    private final ReconciliationResultRepository resultRepository;
    private final TransactionRepository transactionRepository;
    private final ReconciliationEngine reconciliationEngine;

    @Inject
    public ReconciliationExecutionService(
            ReconciliationJobRepository jobRepository,
            ReconciliationResultRepository resultRepository,
            TransactionRepository transactionRepository,
            ReconciliationEngine reconciliationEngine) {
        this.jobRepository = jobRepository;
        this.resultRepository = resultRepository;
        this.transactionRepository = transactionRepository;
        this.reconciliationEngine = reconciliationEngine;
    }

    /**
     * Reconciles every imported transaction associated with a processing job.
     *
     * @param jobId job to execute
     * @return completed job with consistent transaction statistics
     */
    @Transactional
    public ReconciliationJob execute(
            UUID jobId,
            UUID ownerId,
            SettingsRequest.Reconciliation options) {
        ReconciliationJob job =
                jobRepository.findByIdForUpdateAndOwner(jobId, ownerId);
        if (job == null) {
            throw new ResourceNotFoundException("Reconciliation job not found");
        }
        if (job.getStatus() != JobStatus.PROCESSING) {
            throw new ConflictException(
                    "Only processing jobs can execute reconciliation");
        }
        if (resultRepository.count("reconciliationJob.id", jobId) != 0) {
            throw new ConflictException(
                    "Reconciliation results already exist for this job");
        }

        List<Transaction> bankTransactions =
                transactionRepository.findByJobIdAndType(
                        jobId, TransactionType.BANK);
        List<Transaction> internalTransactions =
                transactionRepository.findByJobIdAndType(
                        jobId, TransactionType.INTERNAL);
        List<ReconciliationDecision> decisions =
                reconciliationEngine.reconcile(
                        bankTransactions, internalTransactions, options);

        int totalTransactions = Math.addExact(
                bankTransactions.size(), internalTransactions.size());
        int matchedTransactions = 0;
        int representedTransactions = 0;
        for (ReconciliationDecision decision : decisions) {
            int represented = (decision.bankTransaction() == null ? 0 : 1)
                    + (decision.internalTransaction() == null ? 0 : 1);
            representedTransactions = Math.addExact(
                    representedTransactions, represented);
            if (decision.status() == ReconciliationStatus.MATCHED) {
                matchedTransactions = Math.addExact(
                        matchedTransactions, represented);
            }

            ReconciliationResult result = new ReconciliationResult();
            result.setReconciliationJob(job);
            result.setBankTransaction(decision.bankTransaction());
            result.setInternalTransaction(decision.internalTransaction());
            result.setStatus(decision.status());
            result.setDifferenceAmount(decision.differenceAmount());
            result.setRemarks(decision.remarks());
            resultRepository.persist(result);
        }

        if (representedTransactions != totalTransactions) {
            throw new IllegalStateException(
                    "Reconciliation engine did not account for every transaction");
        }

        int discrepancyCount = totalTransactions - matchedTransactions;
        resultRepository.flush();
        job.setTotalTransactions(totalTransactions);
        job.setMatchedTransactions(matchedTransactions);
        job.setDiscrepancyCount(discrepancyCount);
        job.setStatus(JobStatus.COMPLETED);
        job.setCompletedAt(LocalDateTime.now());
        job.setErrorMessage(null);
        return job;
    }

    public void validateOptions(SettingsRequest.Reconciliation options) {
        reconciliationEngine.validateOptions(options);
    }
}
