package com.fintrack.service;

import java.io.IOException;
import java.nio.file.Path;

/**
 * Internal contract implemented by local and cloud storage providers.
 */
public interface FileStorageProvider {

    String store(Path temporaryFile, long expectedSize);

    void delete(String storageKey) throws IOException;

    Path getStoredFilePath(String storageKey) throws IOException;
}
