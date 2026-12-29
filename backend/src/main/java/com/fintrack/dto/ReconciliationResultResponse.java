
package com.fintrack.dto;

import com.fintrack.enums.ReconciliationStatus;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO representing the outcome of a reconciliation comparison.
 * Includes the matched transaction details, reconciliation status,
 * amount difference, and remarks.
 */
@Schema(description = "One matched pair or discrepancy decision")
public class ReconciliationResultResponse {

    private UUID id;
    private UUID jobId;

    private TransactionResponse bankTransaction;
    private TransactionResponse internalTransaction;

    private ReconciliationStatus status;
    private BigDecimal differenceAmount;
    private String remarks;
    private LocalDateTime createdAt;

    public ReconciliationResultResponse() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getJobId() {
        return jobId;
    }

    public void setJobId(UUID jobId) {
        this.jobId = jobId;
    }

    public TransactionResponse getBankTransaction() {
        return bankTransaction;
    }

    public void setBankTransaction(TransactionResponse bankTransaction) {
        this.bankTransaction = bankTransaction;
    }

    public TransactionResponse getInternalTransaction() {
        return internalTransaction;
    }

    public void setInternalTransaction(TransactionResponse internalTransaction) {
        this.internalTransaction = internalTransaction;
    }

    public ReconciliationStatus getStatus() {
        return status;
    }

    public void setStatus(ReconciliationStatus status) {
        this.status = status;
    }

    public BigDecimal getDifferenceAmount() {
        return differenceAmount;
    }

    public void setDifferenceAmount(BigDecimal differenceAmount) {
        this.differenceAmount = differenceAmount;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
