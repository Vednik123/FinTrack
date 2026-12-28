
package com.fintrack.mapper;

import com.fintrack.dto.JobResponse;
import com.fintrack.entity.ReconciliationJob;
import jakarta.enterprise.context.ApplicationScoped;

/**
 * Mapper responsible for converting ReconciliationJob entities
 * into JobResponse DTOs.
 */
@ApplicationScoped
public class ReconciliationJobMapper {

    public JobResponse toResponse(ReconciliationJob job) {

        if (job == null) {
            return null;
        }

        JobResponse response = new JobResponse();

        response.setId(job.getId());
        response.setJobName(job.getJobName());
        response.setStatus(job.getStatus());

        response.setTotalTransactions(job.getTotalTransactions());
        response.setMatchedTransactions(job.getMatchedTransactions());
        response.setDiscrepancyCount(job.getDiscrepancyCount());

        response.setCreatedAt(job.getCreatedAt());
        response.setStartedAt(job.getStartedAt());
        response.setCompletedAt(job.getCompletedAt());
        response.setErrorMessage(job.getErrorMessage());

        return response;
    }
}
