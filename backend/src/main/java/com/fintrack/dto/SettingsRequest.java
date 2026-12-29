package com.fintrack.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Complete, validated account preference update.
 */
public record SettingsRequest(
        @NotNull @Valid General general,
        @NotNull @Valid Reconciliation reconciliation,
        @NotNull @Valid Notifications notifications) {

    /**
     * Regional and workspace display preferences.
     */
    public record General(
            @NotBlank @Size(min = 2, max = 60) String workspaceName,
            @NotBlank @Pattern(regexp = "[A-Z]{3}") String defaultCurrency,
            @NotBlank @Size(max = 64) String timeZone) {
    }

    /**
     * Matching fields and comparison tolerances.
     */
    public record Reconciliation(
            @NotNull @Valid Criteria criteria,
            @Min(0) @Max(30) int dateToleranceDays,
            @NotNull @DecimalMin("0") @DecimalMax("10000") BigDecimal amountTolerance) {
    }

    /**
     * Matching criteria selected for a reconciliation.
     */
    public record Criteria(
            boolean accountId,
            boolean amount,
            boolean currency,
            boolean date) {
    }

    /**
     * Per-account operational notification preferences.
     */
    public record Notifications(
            boolean processingCompleted,
            boolean reconciliationCompleted,
            boolean processingFailures) {
    }
}
