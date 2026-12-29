
package com.fintrack.controller;

import com.fintrack.dto.FileProcessingResponse;
import com.fintrack.dto.UploadedFileResponse;
import com.fintrack.entity.UploadedFile;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.mapper.UploadedFileMapper;
import com.fintrack.service.UploadedFileService;
import com.fintrack.util.UuidParameterParser;
import com.fintrack.service.CurrentUser;
import io.quarkus.security.Authenticated;

import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import java.util.UUID;

/**
 * REST controller for retrieving uploaded file metadata.
 */
@Path("/api")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Files", description = "Retrieve and validate uploaded files")
public class UploadedFileController {

    private final UploadedFileService fileService;
    private final UploadedFileMapper fileMapper;
    private final CurrentUser currentUser;

    @Inject
    public UploadedFileController(
            UploadedFileService fileService,
            UploadedFileMapper fileMapper,
            CurrentUser currentUser) {
        this.fileService = fileService;
        this.fileMapper = fileMapper;
        this.currentUser = currentUser;
    }

    @GET
    @Path("/files")
    @Operation(summary = "List the authenticated account's uploaded files")
    public Response getFiles() {
        return Response.ok(fileService.getFilesByOwnerId(currentUser.id()).stream()
                .map(fileMapper::toResponse)
                .toList()).build();
    }

    @GET
    @Path("/files/{fileId}")
    @Operation(summary = "Get file metadata")
    public Response getFileById(@PathParam("fileId") String fileIdValue) {
        UUID fileId = UuidParameterParser.parse(fileIdValue, "fileId");
        UploadedFile file = fileService.getFileById(fileId, currentUser.id())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Uploaded file not found"));
        return Response.ok(fileMapper.toResponse(file)).build();
    }

    @POST
    @Path("/files/{fileId}/validate")
    @Consumes(MediaType.WILDCARD)
    @Operation(summary = "Validate a CSV file and import its transactions")
    public Response validateFile(@PathParam("fileId") String fileIdValue) {
        UUID fileId = UuidParameterParser.parse(fileIdValue, "fileId");
        FileProcessingResponse response =
                fileService.validateAndImport(fileId, currentUser.id());
        return Response.ok(response).build();
    }

    @GET
    @Path("/files/{fileId}/status")
    @Operation(summary = "Get file validation and import status")
    public Response getFileProcessingStatus(
            @PathParam("fileId") String fileIdValue) {
        UUID fileId = UuidParameterParser.parse(fileIdValue, "fileId");
        FileProcessingResponse response =
                fileService.getFileProcessingStatus(fileId, currentUser.id());
        return Response.ok(response).build();
    }
}
