package com.fintrack.service;

import com.fintrack.dto.AuthResponse;
import com.fintrack.dto.AuthUserResponse;
import com.fintrack.entity.AppUser;
import com.fintrack.entity.RevokedToken;
import com.fintrack.enums.UserRole;
import com.fintrack.exception.ConflictException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.AppUserRepository;
import com.fintrack.repository.RevokedTokenRepository;
import io.quarkus.elytron.security.common.BcryptUtil;
import io.smallrye.jwt.build.Jwt;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotAuthorizedException;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.jwt.JsonWebToken;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Registers accounts, verifies credentials, and issues or revokes JWTs.
 */
@ApplicationScoped
public class AuthService {

    private static final String ISSUER = "fintrack";
    private static final String INVALID_CREDENTIALS = "Invalid email or password";

    private final AppUserRepository userRepository;
    private final RevokedTokenRepository revokedTokenRepository;
    private final long tokenLifetimeSeconds;

    @Inject
    public AuthService(
            AppUserRepository userRepository,
            RevokedTokenRepository revokedTokenRepository,
            @ConfigProperty(name = "fintrack.auth.token-lifetime-seconds") long tokenLifetimeSeconds) {
        this.userRepository = userRepository;
        this.revokedTokenRepository = revokedTokenRepository;
        this.tokenLifetimeSeconds = tokenLifetimeSeconds;
    }

    @Transactional
    public AuthResponse register(String name, String email, String password) {
        String normalizedEmail = normalizeEmail(email);
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new ConflictException("An account with this email already exists");
        }

        AppUser user = new AppUser();
        user.setName(name.trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(BcryptUtil.bcryptHash(password.toCharArray(), 12));
        user.setRole(UserRole.FINANCE_ANALYST);
        userRepository.persistAndFlush(user);
        return issueToken(user);
    }

    public AuthResponse login(String email, String password) {
        AppUser user = userRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new NotAuthorizedException(INVALID_CREDENTIALS));
        if (!BcryptUtil.matches(password.toCharArray(), user.getPasswordHash())) {
            throw new NotAuthorizedException(INVALID_CREDENTIALS);
        }
        return issueToken(user);
    }

    @Transactional
    public AuthUserResponse updateProfile(UUID userId, String name, String email) {
        AppUser user = userRepository.findByIdOptional(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        String normalizedEmail = normalizeEmail(email);
        userRepository.findByEmail(normalizedEmail)
                .filter(existing -> !existing.getId().equals(userId))
                .ifPresent(existing -> {
                    throw new ConflictException("That email is already used by another account");
                });
        user.setName(name.trim());
        user.setEmail(normalizedEmail);
        return toResponse(user);
    }

    public AuthUserResponse getProfile(UUID userId) {
        return userRepository.findByIdOptional(userId)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
    }

    @Transactional
    public void logout(JsonWebToken token) {
        String tokenId = token.getTokenID();
        if (tokenId == null || tokenId.isBlank()) {
            return;
        }
        if (revokedTokenRepository.findActiveById(tokenId).isEmpty()) {
            revokedTokenRepository.persist(new RevokedToken(
                    tokenId,
                    LocalDateTime.now().plusSeconds(tokenLifetimeSeconds)));
        }
        revokedTokenRepository.delete("expiresAt < ?1", LocalDateTime.now());
    }

    private AuthResponse issueToken(AppUser user) {
        long issuedAt = Instant.now().getEpochSecond();
        String accessToken = Jwt.issuer(ISSUER)
                .subject(user.getId().toString())
                .groups(Set.of(user.getRole().name()))
                .claim("jti", UUID.randomUUID().toString())
                .issuedAt(issuedAt)
                .expiresAt(issuedAt + tokenLifetimeSeconds)
                .sign();
        return new AuthResponse(
                accessToken,
                "Bearer",
                tokenLifetimeSeconds,
                toResponse(user));
    }

    private AuthUserResponse toResponse(AppUser user) {
        return new AuthUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
