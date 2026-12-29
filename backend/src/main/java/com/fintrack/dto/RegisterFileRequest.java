
package com.fintrack.dto;

import com.fintrack.enums.FileType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.eclipse.microprofile.openapi.annotations.media.Schema;

/**
 * Request DTO for registering an uploaded bank or internal transaction file.
 * Validates the file metadata received from the client.
 */
@Schema(description = "Metadata-only registration; does not upload CSV content")
public class RegisterFileRequest {

    @Schema(description = "Original file name")
    @NotBlank(message = "File name is required")
    @Size(max = 255, message = "File name cannot exceed 255 characters")
    private String originalFileName;

    @Schema(description = "File source")
    @NotNull(message = "File type is required")
    private FileType fileType;

    @Schema(description = "File size in bytes")
    @NotNull(message = "File size is required")
    @Positive(message = "File size must be greater than zero")
    private Long fileSize;

    public RegisterFileRequest() {
    }

    public String getOriginalFileName() {
        return originalFileName;
    }

    public void setOriginalFileName(String originalFileName) {
        this.originalFileName = originalFileName;
    }

    public FileType getFileType() {
        return fileType;
    }

    public void setFileType(FileType fileType) {
        this.fileType = fileType;
    }

    public Long getFileSize() {
        return fileSize;
    }

    public void setFileSize(Long fileSize) {
        this.fileSize = fileSize;
    }
}
