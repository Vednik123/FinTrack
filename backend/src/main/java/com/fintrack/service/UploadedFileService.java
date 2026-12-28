
package com.fintrack.service;

import com.fintrack.entity.ReconciliationJob;
import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileStatus;
import com.fintrack.enums.FileType;
import com.fintrack.exception.BadRequestException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.ReconciliationJobRepository;
import com.fintrack.repository.UploadedFileRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Handles business logic related to uploaded files.
 *
 * Registers uploaded file metadata, associates files with
 * reconciliation jobs, and retrieves files for processing.
 */
@ApplicationScoped
public class UploadedFileService {

    private final UploadedFileRepository fileRepository;
    private final ReconciliationJobRepository jobRepository;

    @Inject
    public UploadedFileService(
            UploadedFileRepository fileRepository,
            ReconciliationJobRepository jobRepository) {
        this.fileRepository = fileRepository;
        this.jobRepository = jobRepository;
    }

    /**
     * Registers an uploaded file and associates it with a job.
     */
    @Transactional
    public UploadedFile registerFile(
            UUID jobId,
            String originalFileName,
            FileType fileType,
            Long fileSize) {

        if (originalFileName == null || originalFileName.isBlank()) {
            throw new BadRequestException("File name cannot be empty");
        }

        if (fileType == null) {
            throw new BadRequestException("File type is required");
        }

        if (fileSize == null || fileSize <= 0) {
            throw new BadRequestException("File size must be greater than zero");
        }

        ReconciliationJob job = jobRepository.findByIdOptional(jobId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Reconciliation job not found"));

        UploadedFile uploadedFile = new UploadedFile();

        uploadedFile.setOriginalFileName(originalFileName);
        uploadedFile.setFileType(fileType);
        uploadedFile.setFileStatus(FileStatus.UPLOADED);
        uploadedFile.setFileSize(fileSize);
        uploadedFile.setReconciliationJob(job);

        fileRepository.persist(uploadedFile);

        return uploadedFile;
    }

    /**
     * Retrieves an uploaded file using its UUID.
     */
    public Optional<UploadedFile> getFileById(UUID fileId) {
        return fileRepository.findByIdOptional(fileId);
    }

    /**
     * Retrieves all files associated with a reconciliation job.
     */
    public List<UploadedFile> getFilesByJobId(UUID jobId) {
        return fileRepository.findByJobId(jobId);
    }

    /**
     * Retrieves files of a particular type belonging to a job.
     */
    public List<UploadedFile> getFilesByJobIdAndType(
            UUID jobId, FileType fileType) {
        return fileRepository.findByJobIdAndFileType(jobId, fileType);
    }
}
