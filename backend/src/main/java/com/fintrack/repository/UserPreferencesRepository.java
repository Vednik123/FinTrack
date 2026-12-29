package com.fintrack.repository;

import com.fintrack.entity.UserPreferences;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.Optional;
import java.util.UUID;

/**
 * Provides account-scoped preference lookups.
 */
@ApplicationScoped
public class UserPreferencesRepository
        implements PanacheRepositoryBase<UserPreferences, UUID> {

    public Optional<UserPreferences> findByUserId(UUID userId) {
        return find("user.id", userId).firstResultOptional();
    }
}
