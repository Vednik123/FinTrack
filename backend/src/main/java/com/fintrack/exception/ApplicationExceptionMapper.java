package com.fintrack.exception;

import com.fintrack.dto.ErrorResponse;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

/**
 * Converts application-specific exceptions into standardized
 * HTTP error responses.
 */
@Provider
public class ApplicationExceptionMapper implements ExceptionMapper<ApiException> {

    @Context
    UriInfo uriInfo;

    @Override
    public Response toResponse(ApiException exception) {

        ErrorResponse errorResponse = new ErrorResponse(
                exception.getStatus(),
                exception.getError(),
                exception.getMessage(),
                uriInfo.getPath()
        );

        return Response.status(exception.getStatus())
                .entity(errorResponse)
                .type(MediaType.APPLICATION_JSON)
                .build();
    }
}