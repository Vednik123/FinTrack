package com.fintrack.exception;

import com.fintrack.dto.ErrorResponse;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

/**
 * Converts framework-generated HTTP exceptions into
 * the standardized API error response format.
 */
@Provider
public class WebApplicationExceptionMapper
        implements ExceptionMapper<WebApplicationException> {

    @Context
    UriInfo uriInfo;

    @Override
    public Response toResponse(WebApplicationException exception) {

        int status = exception.getResponse().getStatus();

        String error = exception.getResponse()
                .getStatusInfo()
                .getReasonPhrase();

        ErrorResponse errorResponse = new ErrorResponse(
                status,
                error,
                error,
                uriInfo.getPath()
        );

        return Response.status(status)
                .entity(errorResponse)
                .type(MediaType.APPLICATION_JSON)
                .build();
    }
}