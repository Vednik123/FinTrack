package com.fintrack.dto;

import com.fintrack.enums.FileStatus;
import org.eclipse.microprofile.openapi.annotations.media.Schema;

import java.util.List;
import java.util.UUID;

/**
 * Reports the validation and import outcome for an uploaded transaction file.
 *
 * @param fileId uploaded file identifier
 * @param status final file processing status
 * @param validRecordCount number of rows parsed without row-level errors
 * @param importedRecordCount number of transactions persisted
 * @param message concise processing summary
 * @param errors validation errors, empty when the file is valid
 */
@Schema(description = "Persisted CSV validation and transaction-import outcome")
public record FileProcessingResponse(
        UUID fileId,
        FileStatus status,
        int validRecordCount,
        int importedRecordCount,
        String message,
        List<CsvRowError> errors) {

    public FileProcessingResponse {
        errors = List.copyOf(errors);
    }
}
