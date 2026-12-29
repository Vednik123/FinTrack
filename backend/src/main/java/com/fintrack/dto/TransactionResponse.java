
package com.fintrack.dto;

import com.fintrack.enums.TransactionType;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO containing transaction details.
 * Provides transaction information without exposing entity relationships.
 */
@Schema(description = "Transaction data and its uploaded file identifier")
public class TransactionResponse {

    private UUID id;
    private String transactionReference;
    private String accountNumber;
    private BigDecimal amount;
    private String currency;
    private LocalDate transactionDate;
    private String description;
    private TransactionType transactionType;
    private UUID uploadedFileId;
    private LocalDateTime createdAt;

    public TransactionResponse() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTransactionReference() {
        return transactionReference;
    }

    public void setTransactionReference(String transactionReference) {
        this.transactionReference = transactionReference;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public void setAccountNumber(String accountNumber) {
        this.accountNumber = accountNumber;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public LocalDate getTransactionDate() {
        return transactionDate;
    }

    public void setTransactionDate(LocalDate transactionDate) {
        this.transactionDate = transactionDate;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public TransactionType getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(TransactionType transactionType) {
        this.transactionType = transactionType;
    }

    public UUID getUploadedFileId() {
        return uploadedFileId;
    }

    public void setUploadedFileId(UUID uploadedFileId) {
        this.uploadedFileId = uploadedFileId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
