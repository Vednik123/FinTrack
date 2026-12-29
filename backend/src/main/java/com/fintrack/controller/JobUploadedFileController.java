package com.fintrack.controller;

import com.fintrack.dto.RegisterFileRequest;
import com.fintrack.dto.UploadedFileResponse;
import com.fintrack.entity.UploadedFile;
import com.fintrack.enums.FileType;
import com.fintrack.mapper.UploadedFileMapper;
import com.fintrack.service.UploadedFileService;
import com.fintrack.service.CurrentUser;
import com.fintrack.util.EnumParameterParser;
import com.fintrack.util.UuidParameterParser;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import io.quarkus.security.Authenticated;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for registering and retrieving files associated with a job.
 */
@Path("/api/jobs/{jobId}/files")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Files", description = "Upload and list job transaction files")
public class JobUploadedFileController {

    private final UploadedFileService fileService;
    private final UploadedFileMapper fileMapper;
    private final CurrentUser currentUser;

    @Inject
    public JobUploadedFileController(
            UploadedFileService fileService,
            UploadedFileMapper fileMapper,
            CurrentUser currentUser) {
        this.fileService = fileService;
        this.fileMapper = fileMapper;
        this.currentUser = currentUser;
    }

    @POST
    @Operation(summary = "Register file metadata without uploading file content")
    public Response registerFile(
            @PathParam("jobId") String jobIdValue,
            @Valid RegisterFileRequest request) {
        UUID jobId = UuidParameterParser.parse(jobIdValue, "jobId");

        UploadedFile file = fileService.registerFile(
                jobId,
                currentUser.id(),
                request.getOriginalFileName(),
                request.getFileType(),
                request.getFileSize()
        );

        UploadedFileResponse response = fileMapper.toResponse(file);

        return Response.status(Response.Status.CREATED)
                .entity(response)
                .build();
    }

    @POST
    @Path("/upload")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    @Operation(
            summary = "Upload a BANK or INTERNAL CSV file",
            description = "Multipart fields: file (CSV bytes) and fileType (BANK or INTERNAL).")
    public Response uploadFile(
            @PathParam("jobId") String jobIdValue,
            @RestForm("file") FileUpload file,
            @RestForm("fileType") String fileType) {
        UUID jobId = UuidParameterParser.parse(jobIdValue, "jobId");

        java.nio.file.Path temporaryFile =
                file == null ? null : file.uploadedFile();
        String originalFileName = file == null ? null : file.fileName();
        long fileSize = file == null ? 0 : file.size();

        UploadedFile uploadedFile = fileService.uploadFile(
                jobId,
                currentUser.id(),
                temporaryFile,
                originalFileName,
                fileType,
                fileSize
        );

        UploadedFileResponse response = fileMapper.toResponse(uploadedFile);

        return Response.status(Response.Status.CREATED)
                .entity(response)
                .build();
    }

    @GET
    @Operation(summary = "List a job's uploaded files")
    public Response getFilesByJobId(
            @PathParam("jobId") String jobIdValue,
            @QueryParam("type") String fileTypeValue) {
        UUID jobId = UuidParameterParser.parse(jobIdValue, "jobId");
        FileType fileType = EnumParameterParser.parse(
                fileTypeValue, FileType.class, "type");

        List<UploadedFile> files;

        if (fileType != null) {
            files = fileService.getFilesByJobIdAndType(
                    jobId, fileType, currentUser.id());
        } else {
            files = fileService.getFilesByJobId(jobId, currentUser.id());
        }

        List<UploadedFileResponse> responses = files.stream()
                .map(fileMapper::toResponse)
                .toList();

        return Response.ok(responses).build();
    }
}
