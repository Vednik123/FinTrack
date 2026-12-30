package com.fintrack.service;

import com.fintrack.exception.BadRequestException;

import jakarta.annotation.PreDestroy;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.apache.ApacheHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Optional;
import java.util.UUID;

/**
 * Stores uploaded CSV files in a private Amazon S3 bucket using IAM credentials.
 */
@ApplicationScoped
public class S3FileStorageService implements FileStorageProvider {

    private final String bucketName;
    private final S3Client s3Client;

    @Inject
    public S3FileStorageService(
            @ConfigProperty(name = "fintrack.storage.s3-bucket")
            Optional<String> bucketName,
            @ConfigProperty(name = "fintrack.storage.aws-region")
            Optional<String> region) {
        if (bucketName.isEmpty() || bucketName.get().isBlank()) {
            throw new IllegalArgumentException(
                    "fintrack.storage.s3-bucket must be configured");
        }
        this.bucketName = bucketName.get();
        this.s3Client = S3Client.builder()
                .region(Region.of(region.orElse("ap-south-1")))
                .credentialsProvider(DefaultCredentialsProvider.create())
                .httpClient(ApacheHttpClient.create())
                .build();
    }

    @Override
    public String store(Path temporaryFile, long expectedSize) {
        if (temporaryFile == null
                || !Files.isRegularFile(temporaryFile)
                || expectedSize <= 0) {
            throw new BadRequestException("A non-empty CSV file is required");
        }

        String storageKey = UUID.randomUUID() + ".csv";
        try {
            long actualSize = Files.size(temporaryFile);
            if (actualSize != expectedSize) {
                throw new BadRequestException(
                        "Uploaded file size could not be validated");
            }

            s3Client.putObject(
                    PutObjectRequest.builder()
                            .bucket(bucketName)
                            .key(storageKey)
                            .contentLength(actualSize)
                            .contentType("text/csv")
                            .build(),
                    RequestBody.fromFile(temporaryFile));
            return storageKey;
        } catch (RuntimeException exception) {
            try {
                s3Client.deleteObject(DeleteObjectRequest.builder()
                        .bucket(bucketName)
                        .key(storageKey)
                        .build());
            } catch (RuntimeException cleanupException) {
                exception.addSuppressed(cleanupException);
            }
            throw exception;
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Unable to inspect uploaded file", exception);
        }
    }

    @Override
    public void delete(String storageKey) {
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(bucketName)
                .key(storageKey)
                .build());
    }

    @Override
    public Path getStoredFilePath(String storageKey) throws IOException {
        validateStorageKey(storageKey);
        Path temporaryFile = Files.createTempFile("fintrack-s3-", ".csv");
        temporaryFile.toFile().deleteOnExit();
        try (ResponseInputStream<GetObjectResponse> object =
                     s3Client.getObject(GetObjectRequest.builder()
                             .bucket(bucketName)
                             .key(storageKey)
                             .build())) {
            Files.copy(
                    object,
                    temporaryFile,
                    StandardCopyOption.REPLACE_EXISTING);
        }
        return temporaryFile;
    }

    @PreDestroy
    public void close() {
        s3Client.close();
    }

    private void validateStorageKey(String storageKey) {
        if (storageKey == null || !storageKey.endsWith(".csv")) {
            throw new IllegalArgumentException("Invalid upload storage key");
        }
        String id = storageKey.substring(0, storageKey.length() - 4);
        try {
            if (!UUID.fromString(id).toString().equals(id)) {
                throw new IllegalArgumentException("Invalid upload storage key");
            }
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Invalid upload storage key");
        }
    }
}
