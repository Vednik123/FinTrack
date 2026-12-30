package com.fintrack.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Instance;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.io.IOException;
import java.nio.file.Path;

/**
 * Selects the configured local or Amazon S3 file-storage implementation.
 */
@ApplicationScoped
public class ConfiguredFileStorageService implements FileStorageService {

    private final String provider;
    private final Instance<LocalFileStorageService> localStorage;
    private final Instance<S3FileStorageService> s3Storage;

    @Inject
    public ConfiguredFileStorageService(
            @ConfigProperty(name = "fintrack.storage.provider")
            String provider,
            Instance<LocalFileStorageService> localStorage,
            Instance<S3FileStorageService> s3Storage) {
        this.provider = provider == null ? "local" : provider.toLowerCase();
        this.localStorage = localStorage;
        this.s3Storage = s3Storage;
    }

    @Override
    public String store(Path temporaryFile, long expectedSize) {
        return selectedProvider().store(temporaryFile, expectedSize);
    }

    @Override
    public void delete(String storageKey) throws IOException {
        selectedProvider().delete(storageKey);
    }

    @Override
    public Path getStoredFilePath(String storageKey) throws IOException {
        return selectedProvider().getStoredFilePath(storageKey);
    }

    private FileStorageProvider selectedProvider() {
        if ("s3".equals(provider)) {
            return s3Storage.get();
        }
        if ("local".equals(provider)) {
            return localStorage.get();
        }
        throw new IllegalArgumentException(
                "Unsupported fintrack.storage.provider: " + provider);
    }

}
