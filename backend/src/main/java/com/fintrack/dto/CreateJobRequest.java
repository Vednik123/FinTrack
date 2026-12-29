
package com.fintrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.eclipse.microprofile.openapi.annotations.media.Schema;

/**
 * Request DTO for creating a new reconciliation job.
 * Validates the job name received from the client.
 */
@Schema(description = "Request to create a queued reconciliation job")
public class CreateJobRequest {

    @Schema(description = "Human-readable job name")
    @NotBlank(message = "Job name is required")
    @Size(max = 255, message = "Job name cannot exceed 255 characters")
    private String jobName;

    public CreateJobRequest() {
    }

    public String getJobName() {
        return jobName;
    }

    public void setJobName(String jobName) {
        this.jobName = jobName;
    }
}
