package com.fintrack.exception;

/**
 * Base exception for application-specific API errors.
 * Stores the HTTP status and error description for consistent responses.
 */
public abstract class ApiException extends RuntimeException {

    private final int status;
    private final String error;

    protected ApiException(String message, int status, String error) {
        super(message);
        this.status = status;
        this.error = error;
    }

    public int getStatus() {
        return status;
    }

    public String getError() {
        return error;
    }
}