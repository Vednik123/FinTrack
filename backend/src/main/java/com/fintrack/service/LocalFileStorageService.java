package com.fintrack.service;

import com.fintrack.exception.BadRequestException;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

/**
 * Stores uploaded files under a configured local directory using generated names.
 */
@ApplicationScoped
public class LocalFileStorageService implements FileStorageProvider {

    private final Path uploadDirectory;
    private final long maxFileSizeBytes;

    @Inject
    public LocalFileStorageService(
            @ConfigProperty(name = "fintrack.upload.directory")
            String uploadDirectory,
            @ConfigProperty(name = "fintrack.upload.max-file-size-bytes")
            long maxFileSizeBytes) {
        if (uploadDirectory == null || uploadDirectory.isBlank()) {
            throw new IllegalArgumentException(
                    "fintrack.upload.directory must not be blank");
        }
        if (maxFileSizeBytes <= 0) {
            throw new IllegalArgumentException(
                    "fintrack.upload.max-file-size-bytes must be positive");
        }

        this.uploadDirectory = Path.of(uploadDirectory)
                .toAbsolutePath()
                .normalize();
        this.maxFileSizeBytes = maxFileSizeBytes;
    }

    /**
     * Copies a request-scoped temporary upload into permanent local storage.
     *
     * @return the generated storage key, which is not derived from the client filename
     */
    @Override
    public String store(Path temporaryFile, long expectedSize) {
        if (temporaryFile == null
                || !Files.isRegularFile(temporaryFile, LinkOption.NOFOLLOW_LINKS)) {
            throw new BadRequestException("A CSV file is required");
        }
        if (expectedSize <= 0) {
            throw new BadRequestException("Uploaded file cannot be empty");
        }
        if (expectedSize > maxFileSizeBytes) {
            throw new BadRequestException("Uploaded file exceeds the maximum allowed size");
        }

        Path target = null;
        try {
            long actualSize = Files.size(temporaryFile);
            if (actualSize <= 0) {
                throw new BadRequestException("Uploaded file cannot be empty");
            }
            if (actualSize > maxFileSizeBytes) {
                throw new BadRequestException(
                        "Uploaded file exceeds the maximum allowed size");
            }
            if (actualSize != expectedSize) {
                throw new BadRequestException(
                        "Uploaded file size could not be validated");
            }

            Path storageRoot = getStorageRoot();
            String storageKey = UUID.randomUUID() + ".csv";
            target = resolveStoragePath(storageRoot, storageKey);

            long copiedSize = copyWithSizeLimit(temporaryFile, target);
            if (copiedSize != actualSize) {
                throw new BadRequestException(
                        "Uploaded file size changed while being stored");
            }

            return storageKey;
        } catch (IOException exception) {
            deletePartialFile(target, exception);
            throw new UncheckedIOException(
                    "Unable to store uploaded file", exception);
        } catch (RuntimeException exception) {
            deletePartialFile(target, exception);
            throw exception;
        }
    }

    /**
     * Deletes a previously stored upload after its metadata transaction rolls back.
     */
    @Override
    public void delete(String storageKey) throws IOException {
        Files.deleteIfExists(resolveStoragePath(getStorageRoot(), storageKey));
    }

    /**
     * Resolves a stored CSV key to a regular file beneath the configured root.
     */
    @Override
    public Path getStoredFilePath(String storageKey) throws IOException {
        Path storageRoot = getStorageRoot();
        Path storedFile = resolveStoragePath(storageRoot, storageKey);
        if (!Files.isRegularFile(storedFile, LinkOption.NOFOLLOW_LINKS)) {
            throw new IOException("Stored upload is unavailable");
        }
        return storedFile;
    }

    private long copyWithSizeLimit(Path source, Path target) throws IOException {
        long copiedSize = 0;
        byte[] buffer = new byte[8192];

        try (InputStream input = Files.newInputStream(source);
                OutputStream output = Files.newOutputStream(
                        target,
                        StandardOpenOption.CREATE_NEW,
                        StandardOpenOption.WRITE)) {
            int bytesRead;
            while ((bytesRead = input.read(buffer)) != -1) {
                if (copiedSize > maxFileSizeBytes - bytesRead) {
                    throw new BadRequestException(
                            "Uploaded file exceeds the maximum allowed size");
                }

                output.write(buffer, 0, bytesRead);
                copiedSize += bytesRead;
            }
        }

        return copiedSize;
    }

    private Path getStorageRoot() throws IOException {
        Files.createDirectories(uploadDirectory);
        return uploadDirectory.toRealPath();
    }

    private Path resolveStoragePath(Path storageRoot, String storageKey)
            throws IOException {
        if (storageKey == null || !storageKey.endsWith(".csv")) {
            throw new IOException("Invalid upload storage key");
        }

        String id = storageKey.substring(0, storageKey.length() - ".csv".length());
        try {
            if (!UUID.fromString(id).toString().equals(id)) {
                throw new IOException("Invalid upload storage key");
            }
        } catch (IllegalArgumentException exception) {
            throw new IOException("Invalid upload storage key", exception);
        }

        Path target = storageRoot.resolve(storageKey).normalize();
        if (!target.startsWith(storageRoot)
                || !storageRoot.equals(target.getParent())) {
            throw new IOException("Upload path is outside the storage directory");
        }

        return target;
    }

    private void deletePartialFile(Path target, Exception originalException) {
        if (target == null) {
            return;
        }

        try {
            Files.deleteIfExists(target);
        } catch (IOException cleanupException) {
            originalException.addSuppressed(cleanupException);
        }
    }
}
