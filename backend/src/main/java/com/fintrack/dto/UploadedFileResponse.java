
package com.fintrack.dto;

import com.fintrack.enums.FileStatus;
import com.fintrack.enums.FileType;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO containing uploaded file metadata and processing status.
 * Does not expose the UploadedFile database entity directly.
 */
@Schema(description = "Uploaded file metadata; excludes storage keys and filesystem paths")
public class UploadedFileResponse {

    private UUID id;
    private String originalFileName;
    private FileType fileType;
    private FileStatus fileStatus;
    private Long fileSize;
    private LocalDateTime uploadedAt;
    private UUID jobId;
    private String jobName;
    private Integer validRecordCount;
    private Integer importedRecordCount;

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

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }

    public void setUploadedAt(LocalDateTime uploadedAt) {
        this.uploadedAt = uploadedAt;
    }

    public UUID getJobId() {
        return jobId;
    }

    public void setJobId(UUID jobId) {
        this.jobId = jobId;
    }

    public String getJobName() {
        return jobName;
    }

    public void setJobName(String jobName) {
        this.jobName = jobName;
    }

    public Integer getValidRecordCount() {
        return validRecordCount;
    }

    public void setValidRecordCount(Integer validRecordCount) {
        this.validRecordCount = validRecordCount;
    }

    public Integer getImportedRecordCount() {
        return importedRecordCount;
    }

    public void setImportedRecordCount(Integer importedRecordCount) {
        this.importedRecordCount = importedRecordCount;
    }
}
