
package com.fintrack.service;

import com.fintrack.dto.CsvParseResult;
import com.fintrack.dto.CsvRowError;
import com.fintrack.dto.FileProcessingResponse;
import com.fintrack.entity.ReconciliationJob;
import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileStatus;
import com.fintrack.enums.FileType;
import com.fintrack.enums.JobStatus;
import com.fintrack.exception.BadRequestException;
import com.fintrack.exception.ConflictException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.ReconciliationJobRepository;
import com.fintrack.repository.UploadedFileRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.Json;
import jakarta.json.JsonArray;
import jakarta.json.JsonArrayBuilder;
import jakarta.json.JsonObject;
import jakarta.json.JsonObjectBuilder;
import jakarta.json.JsonReader;
import jakarta.json.JsonValue;
import jakarta.transaction.Status;
import jakarta.transaction.Synchronization;
import jakarta.transaction.Transactional;
import jakarta.transaction.TransactionSynchronizationRegistry;

import org.jboss.logging.Logger;

import java.io.IOException;
import java.io.StringReader;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Handles business logic related to uploaded files.
 *
 * Registers uploaded file metadata, associates files with
 * reconciliation jobs, and retrieves files for processing.
 */
@ApplicationScoped
public class UploadedFileService {

    private static final Logger LOG =
            Logger.getLogger(UploadedFileService.class);

    private final UploadedFileRepository fileRepository;
    private final ReconciliationJobRepository jobRepository;
    private final LocalFileStorageService fileStorageService;
    private final TransactionSynchronizationRegistry transactionRegistry;
    private final CsvParsingService csvParsingService;
    private final TransactionService transactionService;

    @Inject
    public UploadedFileService(
            UploadedFileRepository fileRepository,
            ReconciliationJobRepository jobRepository,
            LocalFileStorageService fileStorageService,
            TransactionSynchronizationRegistry transactionRegistry,
            CsvParsingService csvParsingService,
            TransactionService transactionService) {
        this.fileRepository = fileRepository;
        this.jobRepository = jobRepository;
        this.fileStorageService = fileStorageService;
        this.transactionRegistry = transactionRegistry;
        this.csvParsingService = csvParsingService;
        this.transactionService = transactionService;
    }

    /**
     * Registers an uploaded file and associates it with a job.
     */
    @Transactional
    public UploadedFile registerFile(
            UUID jobId,
            UUID ownerId,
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

        ReconciliationJob job =
                jobRepository.findByIdForUpdateAndOwner(jobId, ownerId);
        if (job == null) {
            throw new ResourceNotFoundException("Reconciliation job not found");
        }
        if (job.getStatus() != JobStatus.QUEUED) {
            throw new ConflictException(
                    "Files can only be registered for queued jobs");
        }

        UploadedFile uploadedFile = new UploadedFile();

        uploadedFile.setOriginalFileName(originalFileName);
        uploadedFile.setFileType(fileType);
        uploadedFile.setFileStatus(FileStatus.UPLOADED);
        uploadedFile.setFileSize(fileSize);
        uploadedFile.setReconciliationJob(job);
        if (fileType == FileType.BANK) {
            job.setBankFileName(originalFileName);
        } else {
            job.setInternalFileName(originalFileName);
        }

        fileRepository.persist(uploadedFile);

        return uploadedFile;
    }

    /**
     * Stores an uploaded CSV and persists its metadata for a queued job.
     */
    @Transactional
    public UploadedFile uploadFile(
            UUID jobId,
            UUID ownerId,
            Path temporaryFile,
            String originalFileName,
            String fileTypeValue,
            long fileSize) {

        ReconciliationJob job =
                jobRepository.findByIdForUpdateAndOwner(jobId, ownerId);
        if (job == null) {
            throw new ResourceNotFoundException("Reconciliation job not found");
        }

        if (job.getStatus() != JobStatus.QUEUED) {
            throw new ConflictException(
                    "Files can only be uploaded to queued jobs");
        }

        if (temporaryFile == null) {
            throw new BadRequestException("A CSV file is required");
        }

        String safeOriginalFileName = normalizeFileName(originalFileName);
        if (!safeOriginalFileName.toLowerCase(Locale.ROOT).endsWith(".csv")) {
            throw new BadRequestException("Uploaded file must have a .csv extension");
        }

        if (fileSize <= 0) {
            throw new BadRequestException("Uploaded file cannot be empty");
        }

        FileType fileType = parseFileType(fileTypeValue);
        AtomicReference<String> storageKeyForRollback = new AtomicReference<>();

        transactionRegistry.registerInterposedSynchronization(
                new Synchronization() {
                    @Override
                    public void beforeCompletion() {
                    }

                    @Override
                    public void afterCompletion(int status) {
                        if (status == Status.STATUS_COMMITTED) {
                            return;
                        }

                        String storageKey = storageKeyForRollback.get();
                        if (storageKey == null) {
                            return;
                        }

                        try {
                            fileStorageService.delete(storageKey);
                        } catch (IOException exception) {
                            LOG.error(
                                    "Could not remove uploaded file after database rollback",
                                    exception);
                        }
                    }
                });

        String storageKey = fileStorageService.store(temporaryFile, fileSize);
        storageKeyForRollback.set(storageKey);

        UploadedFile uploadedFile = new UploadedFile();
        uploadedFile.setOriginalFileName(safeOriginalFileName);
        uploadedFile.setFileType(fileType);
        uploadedFile.setFileStatus(FileStatus.UPLOADED);
        uploadedFile.setFileSize(fileSize);
        uploadedFile.setStorageKey(storageKey);
        uploadedFile.setReconciliationJob(job);
        if (fileType == FileType.BANK) {
            job.setBankFileName(safeOriginalFileName);
        } else {
            job.setInternalFileName(safeOriginalFileName);
        }

        fileRepository.persistAndFlush(uploadedFile);

        return uploadedFile;
    }

    /**
     * Validates an uploaded CSV and imports its rows atomically when valid.
     * A file row lock prevents concurrent requests from importing the same file twice.
     *
     * @param fileId uploaded file identifier
     * @return validation and import summary
     */
    @Transactional
    public FileProcessingResponse validateAndImport(
            UUID fileId, UUID ownerId) {
        UploadedFile file =
                fileRepository.findByIdForUpdateAndOwner(fileId, ownerId);
        if (file == null) {
            throw new ResourceNotFoundException("Uploaded file not found");
        }
        if (file.getFileStatus() != FileStatus.UPLOADED) {
            throw new ConflictException(
                    "Only files in UPLOADED status can be validated or imported");
        }

        ReconciliationJob job = file.getReconciliationJob();
        if (job.getStatus() != JobStatus.QUEUED) {
            throw new ConflictException(
                    "Files can only be validated for queued jobs");
        }
        if (file.getStorageKey() == null || file.getStorageKey().isBlank()) {
            throw new ConflictException(
                    "This metadata-only file has no stored CSV content to validate");
        }

        Path storedFile;
        try {
            storedFile = fileStorageService.getStoredFilePath(file.getStorageKey());
        } catch (IOException exception) {
            throw new ConflictException(
                    "Stored CSV content is unavailable; upload the file again");
        }

        file.setFileStatus(FileStatus.VALIDATING);
        CsvParseResult parseResult = csvParsingService.parse(storedFile);
        file.setValidRecordCount(parseResult.transactions().size());
        file.setValidationErrors(serializeErrors(parseResult.errors()));

        if (!parseResult.isValid()) {
            file.setFileStatus(FileStatus.INVALID);
            file.setImportedRecordCount(0);
            return toProcessingResponse(
                    file,
                    "CSV validation failed; no transactions were imported",
                    parseResult.errors());
        }

        file.setFileStatus(FileStatus.VALIDATED);
        transactionService.importTransactions(file, parseResult.transactions());
        file.setFileStatus(FileStatus.PROCESSED);
        file.setImportedRecordCount(parseResult.transactions().size());

        return toProcessingResponse(
                file,
                "CSV validated and imported successfully",
                List.of());
    }

    /**
     * Retrieves an uploaded file using its UUID.
     */
    public Optional<UploadedFile> getFileById(UUID fileId, UUID ownerId) {
        return fileRepository.findByIdAndOwnerId(fileId, ownerId);
    }

    /**
     * Retrieves the persisted validation and import summary for a file.
     */
    public FileProcessingResponse getFileProcessingStatus(
            UUID fileId, UUID ownerId) {
        UploadedFile file = fileRepository.findByIdAndOwnerId(fileId, ownerId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Uploaded file not found"));
        return toProcessingResponse(
                file,
                summaryMessage(file.getFileStatus()),
                deserializeErrors(file.getValidationErrors()));
    }

    /**
     * Retrieves all files associated with a reconciliation job.
     */
    public List<UploadedFile> getFilesByJobId(
            UUID jobId, UUID ownerId) {
        ensureJobExists(jobId, ownerId);
        return fileRepository.findByJobIdAndOwnerId(jobId, ownerId);
    }

    /**
     * Retrieves files of a particular type belonging to a job.
     */
    public List<UploadedFile> getFilesByJobIdAndType(
            UUID jobId, FileType fileType, UUID ownerId) {
        ensureJobExists(jobId, ownerId);
        return fileRepository.findByJobIdAndFileTypeAndOwnerId(
                jobId, fileType, ownerId);
    }

    public List<UploadedFile> getFilesByOwnerId(UUID ownerId) {
        return fileRepository.findByOwnerId(ownerId);
    }

    private void ensureJobExists(UUID jobId, UUID ownerId) {
        if (jobRepository.findByIdAndOwnerId(jobId, ownerId) == null) {
            throw new ResourceNotFoundException("Reconciliation job not found");
        }
    }

    private FileProcessingResponse toProcessingResponse(
            UploadedFile file,
            String message,
            List<CsvRowError> errors) {
        return new FileProcessingResponse(
                file.getId(),
                file.getFileStatus(),
                file.getValidRecordCount() == null ? 0 : file.getValidRecordCount(),
                file.getImportedRecordCount() == null ? 0 : file.getImportedRecordCount(),
                message,
                errors);
    }

    private String serializeErrors(List<CsvRowError> errors) {
        JsonArrayBuilder array = Json.createArrayBuilder();
        for (CsvRowError error : errors) {
            JsonObjectBuilder item = Json.createObjectBuilder()
                    .add("rowNumber", error.rowNumber())
                    .add("column", error.column())
                    .add("message", error.message());
            array.add(item);
        }
        return array.build().toString();
    }

    private List<CsvRowError> deserializeErrors(String serializedErrors) {
        if (serializedErrors == null || serializedErrors.isBlank()) {
            return List.of();
        }
        try (JsonReader reader =
                     Json.createReader(new StringReader(serializedErrors))) {
            JsonArray array = reader.readArray();
            List<CsvRowError> errors = new ArrayList<>(array.size());
            for (JsonValue value : array) {
                JsonObject error = value.asJsonObject();
                errors.add(new CsvRowError(
                        error.getJsonNumber("rowNumber").longValueExact(),
                        error.getString("column"),
                        error.getString("message")));
            }
            return List.copyOf(errors);
        } catch (jakarta.json.JsonException | ArithmeticException exception) {
            LOG.error("Could not read persisted CSV validation summary", exception);
            throw new IllegalStateException(
                    "Stored CSV validation summary is unavailable", exception);
        }
    }

    private String summaryMessage(FileStatus status) {
        return switch (status) {
            case UPLOADED -> "File has not been validated";
            case VALIDATING -> "File validation is in progress";
            case VALIDATED -> "File is validated and awaiting import";
            case INVALID -> "CSV validation failed; no transactions were imported";
            case PROCESSING -> "File import is in progress";
            case PROCESSED -> "CSV validated and imported successfully";
        };
    }

    private String normalizeFileName(String originalFileName) {
        if (originalFileName == null || originalFileName.isBlank()) {
            throw new BadRequestException("Uploaded CSV filename is required");
        }

        String normalizedPath = originalFileName.replace('\\', '/');
        String fileName = normalizedPath.substring(
                normalizedPath.lastIndexOf('/') + 1);

        if (fileName.isBlank() || fileName.length() > 255) {
            throw new BadRequestException(
                    "Uploaded filename must be between 1 and 255 characters");
        }

        return fileName;
    }

    private FileType parseFileType(String fileTypeValue) {
        if (fileTypeValue == null || fileTypeValue.isBlank()) {
            throw new BadRequestException("fileType must be BANK or INTERNAL");
        }

        try {
            return FileType.valueOf(
                    fileTypeValue.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException("fileType must be BANK or INTERNAL");
        }
    }
}
