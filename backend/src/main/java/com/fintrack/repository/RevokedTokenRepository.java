package com.fintrack.repository;

import com.fintrack.entity.RevokedToken;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Provides lookups for revoked authentication tokens.
 */
@ApplicationScoped
public class RevokedTokenRepository
        implements PanacheRepositoryBase<RevokedToken, String> {

    public boolean isRevoked(String tokenId) {
        return find("tokenId = ?1 and expiresAt > ?2", tokenId, LocalDateTime.now())
                .firstResultOptional()
                .isPresent();
    }

    public Optional<RevokedToken> findActiveById(String tokenId) {
        return find("tokenId = ?1 and expiresAt > ?2", tokenId, LocalDateTime.now())
                .firstResultOptional();
    }
}
