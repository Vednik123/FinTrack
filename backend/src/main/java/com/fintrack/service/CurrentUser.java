package com.fintrack.service;

import com.fintrack.exception.ResourceNotFoundException;
import org.eclipse.microprofile.jwt.JsonWebToken;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.util.UUID;

/**
 * Resolves the authenticated JWT subject to its account identifier.
 */
@ApplicationScoped
public class CurrentUser {

    private final JsonWebToken token;

    @Inject
    public CurrentUser(JsonWebToken token) {
        this.token = token;
    }

    public UUID id() {
        try {
            return UUID.fromString(token.getSubject());
        } catch (IllegalArgumentException | NullPointerException exception) {
            throw new ResourceNotFoundException("Authenticated account not found");
        }
    }
}
