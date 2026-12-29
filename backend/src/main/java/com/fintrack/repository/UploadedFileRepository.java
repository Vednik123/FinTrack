package com.fintrack.repository;

import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileType;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.UUID;

/**
 * Provides database operations and custom queries for uploaded files.
 */
@ApplicationScoped
public class UploadedFileRepository
        implements PanacheRepositoryBase<UploadedFile, UUID> {

    public List<UploadedFile> findByJobId(UUID jobId) {
        return find("reconciliationJob.id = ?1 order by uploadedAt, id", jobId).list();
    }

    public List<UploadedFile> findByJobIdAndFileType(UUID jobId, FileType fileType) {
        return find(
                "reconciliationJob.id = ?1 and fileType = ?2 order by uploadedAt, id",
                jobId,
                fileType)
                .list();
    }

    public UploadedFile findByIdForUpdate(UUID fileId) {
        return findById(fileId, LockModeType.PESSIMISTIC_WRITE);
    }
}