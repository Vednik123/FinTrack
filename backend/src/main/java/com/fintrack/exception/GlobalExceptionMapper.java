package com.fintrack.exception;

import com.fintrack.dto.ErrorResponse;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import org.jboss.logging.Logger;

import java.util.NoSuchElementException;

/**
 * Handles unexpected exceptions and legacy application exceptions
 * that do not have a dedicated exception mapper.
 */
@Provider
public class GlobalExceptionMapper implements ExceptionMapper<Exception> {

    private static final Logger LOG =
            Logger.getLogger(GlobalExceptionMapper.class);

    @Context
    UriInfo uriInfo;

    @Override
    public Response toResponse(Exception exception) {

        int status;
        String error;
        String message;

        if (exception instanceof IllegalArgumentException) {

            status = 400;
            error = "Bad Request";
            message = exception.getMessage();

        } else if (exception instanceof IllegalStateException) {

            status = 409;
            error = "Conflict";
            message = exception.getMessage();

        } else if (exception instanceof NoSuchElementException) {

            status = 404;
            error = "Resource Not Found";
            message = exception.getMessage();

        } else {

            status = 500;
            error = "Internal Server Error";
            message = "An unexpected error occurred.";

            LOG.error("Unexpected application error", exception);
        }

        ErrorResponse errorResponse = new ErrorResponse(
                status,
                error,
                message,
                uriInfo.getPath()
        );

        return Response.status(status)
                .entity(errorResponse)
                .type(MediaType.APPLICATION_JSON)
                .build();
    }
}