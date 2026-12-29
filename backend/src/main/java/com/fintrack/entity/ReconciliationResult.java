
package com.fintrack.entity;

import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.enums.DiscrepancyStatus;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Stores the result of comparing bank and internal transactions.
 *
 * Each record belongs to a reconciliation job and can reference
 * the corresponding bank transaction, internal transaction,
 * and the final reconciliation status.
 */
@Entity
@Table(
    name = "reconciliation_results",
    indexes = {
        @Index(name = "idx_result_job", columnList = "reconciliation_job_id"),
        @Index(name = "idx_result_status", columnList = "status")
    }
)
public class ReconciliationResult {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reconciliation_job_id", nullable = false)
    private ReconciliationJob reconciliationJob;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bank_transaction_id")
    private Transaction bankTransaction;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "internal_transaction_id")
    private Transaction internalTransaction;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReconciliationStatus status;

    @Column(name = "difference_amount", precision = 19, scale = 4)
    private java.math.BigDecimal differenceAmount;

    @Column(name = "remarks", length = 1000)
    private String remarks;

    @Enumerated(EnumType.STRING)
    @Column(name = "resolution_status", length = 24)
    private DiscrepancyStatus resolutionStatus;

    @Column(name = "resolution_note", length = 2000)
    private String resolutionNote;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public ReconciliationResult() {
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (status != ReconciliationStatus.MATCHED && resolutionStatus == null) {
            resolutionStatus = DiscrepancyStatus.OPEN;
        }
    }

    // Getters and Setters

    public UUID getId() {
        return id;
    }

    public ReconciliationJob getReconciliationJob() {
        return reconciliationJob;
    }

    public void setReconciliationJob(ReconciliationJob reconciliationJob) {
        this.reconciliationJob = reconciliationJob;
    }

    public Transaction getBankTransaction() {
        return bankTransaction;
    }

    public void setBankTransaction(Transaction bankTransaction) {
        this.bankTransaction = bankTransaction;
    }

    public Transaction getInternalTransaction() {
        return internalTransaction;
    }

    public void setInternalTransaction(Transaction internalTransaction) {
        this.internalTransaction = internalTransaction;
    }

    public ReconciliationStatus getStatus() {
        return status;
    }

    public void setStatus(ReconciliationStatus status) {
        this.status = status;
    }

    public java.math.BigDecimal getDifferenceAmount() {
        return differenceAmount;
    }

    public void setDifferenceAmount(java.math.BigDecimal differenceAmount) {
        this.differenceAmount = differenceAmount;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public DiscrepancyStatus getResolutionStatus() {
        return resolutionStatus;
    }

    public void setResolutionStatus(DiscrepancyStatus resolutionStatus) {
        this.resolutionStatus = resolutionStatus;
    }

    public String getResolutionNote() {
        return resolutionNote;
    }

    public void setResolutionNote(String resolutionNote) {
        this.resolutionNote = resolutionNote;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
