package com.fintrack.repository;

import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileType;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.LockModeType;
import java.util.Optional;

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

    public List<UploadedFile> findByOwnerId(UUID ownerId) {
        return find(
                "reconciliationJob.owner.id = ?1 order by uploadedAt desc, id desc",
                ownerId).list();
    }

    public List<UploadedFile> findByJobIdAndOwnerId(UUID jobId, UUID ownerId) {
        return find(
                "reconciliationJob.id = ?1 and reconciliationJob.owner.id = ?2 "
                        + "order by uploadedAt, id",
                jobId,
                ownerId).list();
    }

    public List<UploadedFile> findByJobIdAndFileTypeAndOwnerId(
            UUID jobId, FileType fileType, UUID ownerId) {
        return find(
                "reconciliationJob.id = ?1 and fileType = ?2 "
                        + "and reconciliationJob.owner.id = ?3 "
                        + "order by uploadedAt, id",
                jobId,
                fileType,
                ownerId).list();
    }

    public Optional<UploadedFile> findByIdAndOwnerId(UUID fileId, UUID ownerId) {
        return find(
                "id = ?1 and reconciliationJob.owner.id = ?2",
                fileId,
                ownerId).firstResultOptional();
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

    public UploadedFile findByIdForUpdateAndOwner(
            UUID fileId, UUID ownerId) {
        return find(
                "id = ?1 and reconciliationJob.owner.id = ?2",
                fileId,
                ownerId)
                .withLock(LockModeType.PESSIMISTIC_WRITE)
                .firstResult();
    }
}