
package com.fintrack.mapper;

import com.fintrack.dto.UploadedFileResponse;
import com.fintrack.entity.UploadedFile;
import jakarta.enterprise.context.ApplicationScoped;

/**
 * Mapper responsible for converting UploadedFile entities
 * into UploadedFileResponse DTOs.
 */
@ApplicationScoped
public class UploadedFileMapper {

    public UploadedFileResponse toResponse(UploadedFile file) {

        if (file == null) {
            return null;
        }

        UploadedFileResponse response = new UploadedFileResponse();

        response.setId(file.getId());
        response.setOriginalFileName(file.getOriginalFileName());
        response.setFileType(file.getFileType());
        response.setFileStatus(file.getFileStatus());
        response.setFileSize(file.getFileSize());
        response.setUploadedAt(file.getUploadedAt());
        response.setJobId(file.getReconciliationJob().getId());
        response.setJobName(file.getReconciliationJob().getJobName());
        response.setValidRecordCount(file.getValidRecordCount());
        response.setImportedRecordCount(file.getImportedRecordCount());

        return response;
    }
}
