package com.fintrack.dto;

import com.fintrack.enums.UserRole;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Public account data that excludes credential material.
 */
public record AuthUserResponse(
        UUID id,
        String name,
        String email,
        UserRole role,
        LocalDateTime createdAt) {
}
