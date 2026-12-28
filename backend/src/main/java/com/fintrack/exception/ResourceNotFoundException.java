package com.fintrack.exception;

/**
 * Represents an error raised when a requested resource
 * does not exist in the system.
 */
public class ResourceNotFoundException extends ApiException {

    public ResourceNotFoundException(String message) {
        super(message, 404, "Resource Not Found");
    }
}