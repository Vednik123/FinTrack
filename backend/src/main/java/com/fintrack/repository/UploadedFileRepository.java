package com.fintrack.repository;

import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileType;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

/**
 * Provides database operations and custom queries for uploaded files.
 */
@ApplicationScoped
public class UploadedFileRepository
        implements PanacheRepositoryBase<UploadedFile, UUID> {

    public List<UploadedFile> findByJobId(UUID jobId) {
        return find("reconciliationJob.id", jobId).list();
    }

    public List<UploadedFile> findByJobIdAndFileType(UUID jobId, FileType fileType) {
        return find("reconciliationJob.id = ?1 and fileType = ?2",
                jobId, fileType).list();
    }
}