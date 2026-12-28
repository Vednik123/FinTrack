package com.fintrack.exception;

/**
 * Represents an invalid client request, such as missing
 * information or invalid business input.
 */
public class BadRequestException extends ApiException {

    public BadRequestException(String message) {
        super(message, 400, "Bad Request");
    }
}