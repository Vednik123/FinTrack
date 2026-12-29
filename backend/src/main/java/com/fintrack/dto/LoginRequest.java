package com.fintrack.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Validated email and password login input.
 */
public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password) {
}
