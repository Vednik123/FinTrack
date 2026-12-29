package com.fintrack.exception;

import com.fintrack.dto.ErrorResponse;

import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;

/**
 * Verifies application error statuses and ensures unexpected details stay private.
 */
class ExceptionMapperTest {

    @Test
    void applicationExceptionsRetainTheirDeclaredStatuses() {
        ApplicationExceptionMapper mapper = new ApplicationExceptionMapper();
        mapper.uriInfo = uriInfo();

        assertEquals(400, mapper.toResponse(
                new BadRequestException("Invalid request")).getStatus());
        assertEquals(404, mapper.toResponse(
                new ResourceNotFoundException("Not found")).getStatus());
        assertEquals(409, mapper.toResponse(
                new ConflictException("Invalid state")).getStatus());
    }

    @Test
    void unexpectedErrorsReturnGenericServerResponse() {
        GlobalExceptionMapper mapper = new GlobalExceptionMapper();
        mapper.uriInfo = uriInfo();

        Response response = mapper.toResponse(
                new IllegalStateException("private filesystem path"));

        assertEquals(500, response.getStatus());
        ErrorResponse body = assertInstanceOf(ErrorResponse.class, response.getEntity());
        assertEquals("An unexpected error occurred.", body.getMessage());
        assertFalse(body.getMessage().contains("filesystem"));
    }

    private UriInfo uriInfo() {
        return (UriInfo) Proxy.newProxyInstance(
                UriInfo.class.getClassLoader(),
                new Class<?>[] {UriInfo.class},
                (proxy, method, args) ->
                        method.getName().equals("getPath") ? "/test" : null);
    }
}
