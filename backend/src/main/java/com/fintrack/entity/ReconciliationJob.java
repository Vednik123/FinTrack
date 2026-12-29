
package com.fintrack.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;
import com.fintrack.enums.JobStatus;
import com.fintrack.entity.AppUser;
@Entity
@Table(
    name = "reconciliation_jobs",
    indexes = {
        @Index(name = "idx_job_status_created", columnList = "status, created_at"),
        @Index(name = "idx_job_owner_created", columnList = "owner_user_id, created_at")
    }
)
public class ReconciliationJob {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "job_name", nullable = false)
    private String jobName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_user_id")
    private AppUser owner;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private JobStatus status;

    @Column(name = "bank_file_name")
    private String bankFileName;

    @Column(name = "internal_file_name")
    private String internalFileName;

    @Column(name = "total_transactions")
    private Integer totalTransactions = 0;

    @Column(name = "matched_transactions")
    private Integer matchedTransactions = 0;

    @Column(name = "discrepancy_count")
    private Integer discrepancyCount = 0;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "error_message", length = 2000)
    private String errorMessage;

    public ReconciliationJob() {
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    // Getters and Setters

    public UUID getId() {
        return id;
    }

    public String getJobName() {
        return jobName;
    }

    public void setJobName(String jobName) {
        this.jobName = jobName;
    }

    public AppUser getOwner() {
        return owner;
    }

    public void setOwner(AppUser owner) {
        this.owner = owner;
    }

    public JobStatus getStatus() {
        return status;
    }

    public void setStatus(JobStatus status) {
        this.status = status;
    }

    public String getBankFileName() {
        return bankFileName;
    }

    public void setBankFileName(String bankFileName) {
        this.bankFileName = bankFileName;
    }

    public String getInternalFileName() {
        return internalFileName;
    }

    public void setInternalFileName(String internalFileName) {
        this.internalFileName = internalFileName;
    }

    public Integer getTotalTransactions() {
        return totalTransactions;
    }

    public void setTotalTransactions(Integer totalTransactions) {
        this.totalTransactions = totalTransactions;
    }

    public Integer getMatchedTransactions() {
        return matchedTransactions;
    }

    public void setMatchedTransactions(Integer matchedTransactions) {
        this.matchedTransactions = matchedTransactions;
    }

    public Integer getDiscrepancyCount() {
        return discrepancyCount;
    }

    public void setDiscrepancyCount(Integer discrepancyCount) {
        this.discrepancyCount = discrepancyCount;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(LocalDateTime startedAt) {
        this.startedAt = startedAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }
}
