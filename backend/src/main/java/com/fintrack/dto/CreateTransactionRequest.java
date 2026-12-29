
package com.fintrack.dto;

import com.fintrack.enums.TransactionType;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request DTO for creating a bank or internal transaction.
 * Validates transaction details before they reach the service layer.
 */
@Schema(description = "A manually supplied financial transaction")
public class CreateTransactionRequest {

    @Schema(description = "Unique source reference")
    @NotBlank(message = "Transaction reference is required")
    @Size(max = 100, message = "Transaction reference cannot exceed 100 characters")
    private String transactionReference;

    @Schema(description = "Source account number")
    @NotBlank(message = "Account number is required")
    @Size(max = 50, message = "Account number cannot exceed 50 characters")
    private String accountNumber;

    @Schema(description = "Signed amount with up to four fractional digits")
    @NotNull(message = "Transaction amount is required")
    @Digits(integer = 15, fraction = 4, message = "Amount must fit precision 19 and scale 4")
    private BigDecimal amount;

    @Schema(description = "Three-letter uppercase currency code")
    @NotBlank(message = "Currency is required")
    @Pattern(regexp = "^[A-Z]{3}$", message = "Currency must be a valid 3-letter uppercase code")
    private String currency;

    @Schema(description = "Transaction date in ISO yyyy-MM-dd format")
    @NotNull(message = "Transaction date is required")
    private LocalDate transactionDate;

    @Schema(description = "Optional transaction description")
    @Size(max = 500, message = "Description cannot exceed 500 characters")
    private String description;

    @Schema(description = "Must match the uploaded file type")
    @NotNull(message = "Transaction type is required")
    private TransactionType transactionType;

    public CreateTransactionRequest() {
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
}
