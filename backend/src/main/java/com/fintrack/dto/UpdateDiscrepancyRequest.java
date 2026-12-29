package com.fintrack.dto;

import com.fintrack.enums.DiscrepancyStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Validated discrepancy review state and optional resolution note.
 */
public record UpdateDiscrepancyRequest(
        @NotNull DiscrepancyStatus status,
        @Size(max = 2000) String resolutionNote) {
}
