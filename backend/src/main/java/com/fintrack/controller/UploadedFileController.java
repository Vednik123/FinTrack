
package com.fintrack.controller;

import com.fintrack.mapper.UploadedFileMapper;
import com.fintrack.service.UploadedFileService;

import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.UUID;

/**
 * REST controller for retrieving uploaded file metadata.
 */
@Path("/api")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class UploadedFileController {

    private final UploadedFileService fileService;
    private final UploadedFileMapper fileMapper;

    @Inject
    public UploadedFileController(
            UploadedFileService fileService,
            UploadedFileMapper fileMapper) {
        this.fileService = fileService;
        this.fileMapper = fileMapper;
    }

    @GET
    @Path("/files/{fileId}")
    public Response getFileById(@PathParam("fileId") UUID fileId) {

        return fileService.getFileById(fileId)
                .map(file -> Response.ok(
                        fileMapper.toResponse(file)).build())
                .orElseGet(() ->
                        Response.status(Response.Status.NOT_FOUND)
                                .entity("Uploaded file not found")
                                .build());
    }
}
