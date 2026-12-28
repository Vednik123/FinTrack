package com.fintrack.controller;

import com.fintrack.dto.RegisterFileRequest;
import com.fintrack.dto.UploadedFileResponse;
import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileType;
import com.fintrack.mapper.UploadedFileMapper;
import com.fintrack.service.UploadedFileService;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for registering and retrieving files associated with a job.
 */
@Path("/api/jobs/{jobId}/files")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class JobUploadedFileController {

    private final UploadedFileService fileService;
    private final UploadedFileMapper fileMapper;

    @Inject
    public JobUploadedFileController(
            UploadedFileService fileService,
            UploadedFileMapper fileMapper) {
        this.fileService = fileService;
        this.fileMapper = fileMapper;
    }

    @POST
    public Response registerFile(
            @PathParam("jobId") UUID jobId,
            @Valid RegisterFileRequest request) {

        UploadedFile file = fileService.registerFile(
                jobId,
                request.getOriginalFileName(),
                request.getFileType(),
                request.getFileSize()
        );

        UploadedFileResponse response = fileMapper.toResponse(file);

        return Response.status(Response.Status.CREATED)
                .entity(response)
                .build();
    }

    @GET
    public Response getFilesByJobId(
            @PathParam("jobId") UUID jobId,
            @QueryParam("type") FileType fileType) {

        List<UploadedFile> files;

        if (fileType != null) {
            files = fileService.getFilesByJobIdAndType(jobId, fileType);
        } else {
            files = fileService.getFilesByJobId(jobId);
        }

        List<UploadedFileResponse> responses = files.stream()
                .map(fileMapper::toResponse)
                .toList();

        return Response.ok(responses).build();
    }
}
