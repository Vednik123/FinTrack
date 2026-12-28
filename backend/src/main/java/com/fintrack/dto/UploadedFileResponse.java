
package com.fintrack.dto;

import com.fintrack.enums.FileStatus;
import com.fintrack.enums.FileType;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO containing uploaded file metadata and processing status.
 * Does not expose the UploadedFile database entity directly.
 */
public class UploadedFileResponse {

    private UUID id;
    private String originalFileName;
    private FileType fileType;
    private FileStatus fileStatus;
    private Long fileSize;
    private String storageKey;
    private LocalDateTime uploadedAt;

    public UploadedFileResponse() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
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

    public FileStatus getFileStatus() {
        return fileStatus;
    }

    public void setFileStatus(FileStatus fileStatus) {
        this.fileStatus = fileStatus;
    }

    public Long getFileSize() {
        return fileSize;
    }

    public void setFileSize(Long fileSize) {
        this.fileSize = fileSize;
    }

    public String getStorageKey() {
        return storageKey;
    }

    public void setStorageKey(String storageKey) {
        this.storageKey = storageKey;
    }

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }

    public void setUploadedAt(LocalDateTime uploadedAt) {
        this.uploadedAt = uploadedAt;
    }
}
