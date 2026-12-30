package com.fintrack.service;

import java.io.IOException;
import java.nio.file.Path;

/**
 * Abstraction for persistent uploaded-file storage.
 */
public interface FileStorageService {

    String store(Path temporaryFile, long expectedSize);

    void delete(String storageKey) throws IOException;

    Path getStoredFilePath(String storageKey) throws IOException;
}
