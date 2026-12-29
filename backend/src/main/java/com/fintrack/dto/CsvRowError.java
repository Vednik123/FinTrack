package com.fintrack.dto;

import org.eclipse.microprofile.openapi.annotations.media.Schema;

/**
 * Describes a CSV validation error at a specific record and column.
 *
 * @param rowNumber one-based CSV record number, including the header row
 * @param column the logical column name, or {@code headers} for header errors
 * @param message safe, user-facing validation message
 */
@Schema(description = "CSV validation error with one-based record number")
public record CsvRowError(long rowNumber, String column, String message) {
}
