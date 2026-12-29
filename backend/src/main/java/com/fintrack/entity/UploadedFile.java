
package com.fintrack.entity;

import com.fintrack.enums.FileType;
import com.fintrack.enums.FileStatus;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Stores metadata about files uploaded for reconciliation.
 *
 * The CSV content is stored locally; this entity stores its metadata,
 * storage key, and relationship with the corresponding reconciliation job.
 */
@Entity
@Table(
    name = "uploaded_files",
    indexes = {
        @Index(name = "idx_uploaded_file_job", columnList = "reconciliation_job_id"),
        @Index(name = "idx_uploaded_file_job_type", columnList = "reconciliation_job_id, file_type")
    }
)
public class UploadedFile {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "original_file_name", nullable = false)
    private String originalFileName;

    @Enumerated(EnumType.STRING)
    @Column(name = "file_type", nullable = false)
    private FileType fileType;

    @Enumerated(EnumType.STRING)
    @Column(name = "file_status", nullable = false)
    private FileStatus fileStatus = FileStatus.UPLOADED;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "storage_key")
    private String storageKey;

    @Column(name = "valid_record_count")
    private Integer validRecordCount = 0;

    @Column(name = "imported_record_count")
    private Integer importedRecordCount = 0;

    @Column(name = "validation_errors", columnDefinition = "text")
    private String validationErrors;

    @Column(name = "uploaded_at", nullable = false)
    private LocalDateTime uploadedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reconciliation_job_id", nullable = false)
    private ReconciliationJob reconciliationJob;

    public UploadedFile() {
    }

    @PrePersist
    protected void onCreate() {
        uploadedAt = LocalDateTime.now();
    }

    // Getters and Setters

    public UUID getId() {
        return id;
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

    public String getValidationErrors() {
        return validationErrors;
    }

    public void setValidationErrors(String validationErrors) {
        this.validationErrors = validationErrors;
    }

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }

    public ReconciliationJob getReconciliationJob() {
        return reconciliationJob;
    }

    public void setReconciliationJob(ReconciliationJob reconciliationJob) {
        this.reconciliationJob = reconciliationJob;
    }
}
