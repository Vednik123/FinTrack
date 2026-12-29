package com.fintrack.dto;

/**
 * Authentication result containing a short-lived bearer token and public user.
 */
public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        AuthUserResponse user) {
}
