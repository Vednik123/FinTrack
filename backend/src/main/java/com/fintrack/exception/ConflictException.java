package com.fintrack.exception;

/**
 * Represents a conflict with the current state of a resource,
 * such as an invalid job status transition.
 */
public class ConflictException extends ApiException {

    public ConflictException(String message) {
        super(message, 409, "Conflict");
    }
}