package com.fintrack.service;

import com.fintrack.dto.AuthUserResponse;
import com.fintrack.dto.SettingsRequest;
import com.fintrack.dto.WorkspaceSettingsResponse;
import com.fintrack.entity.AppUser;
import com.fintrack.entity.UserPreferences;
import com.fintrack.exception.BadRequestException;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.repository.AppUserRepository;
import com.fintrack.repository.UserPreferencesRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.UUID;

/**
 * Loads and persists settings without allowing client-controlled account roles.
 */
@ApplicationScoped
public class UserPreferencesService {

    private final UserPreferencesRepository preferencesRepository;
    private final AppUserRepository userRepository;

    @Inject
    public UserPreferencesService(
            UserPreferencesRepository preferencesRepository,
            AppUserRepository userRepository) {
        this.preferencesRepository = preferencesRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public WorkspaceSettingsResponse get(UUID userId) {
        AppUser user = userRepository.findByIdOptional(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        UserPreferences preferences = preferencesRepository.findByUserId(userId)
                .orElseGet(() -> createDefaults(user));
        return toResponse(user, preferences);
    }

    @Transactional
    public WorkspaceSettingsResponse update(UUID userId, SettingsRequest request) {
        SettingsRequest.Criteria criteria = request.reconciliation().criteria();
        if (!criteria.accountId() && !criteria.amount()
                && !criteria.currency() && !criteria.date()) {
            throw new BadRequestException(
                    "At least one reconciliation matching criterion must be selected");
        }
        AppUser user = userRepository.findByIdOptional(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        UserPreferences preferences = preferencesRepository.findByUserId(userId)
                .orElseGet(() -> createDefaults(user));

        preferences.setWorkspaceName(request.general().workspaceName().trim());
        preferences.setDefaultCurrency(request.general().defaultCurrency());
        preferences.setTimeZone(request.general().timeZone());
        preferences.setMatchAccountId(criteria.accountId());
        preferences.setMatchAmount(criteria.amount());
        preferences.setMatchCurrency(criteria.currency());
        preferences.setMatchDate(criteria.date());
        preferences.setDateToleranceDays(request.reconciliation().dateToleranceDays());
        preferences.setAmountTolerance(request.reconciliation().amountTolerance());
        preferences.setNotifyProcessingCompleted(
                request.notifications().processingCompleted());
        preferences.setNotifyReconciliationCompleted(
                request.notifications().reconciliationCompleted());
        preferences.setNotifyProcessingFailures(
                request.notifications().processingFailures());
        return toResponse(user, preferences);
    }

    private UserPreferences createDefaults(AppUser user) {
        UserPreferences preferences = new UserPreferences();
        preferences.setUser(user);
        preferencesRepository.persistAndFlush(preferences);
        return preferences;
    }

    private WorkspaceSettingsResponse toResponse(
            AppUser user, UserPreferences preferences) {
        return new WorkspaceSettingsResponse(
                new SettingsRequest.General(
                        preferences.getWorkspaceName(),
                        preferences.getDefaultCurrency(),
                        preferences.getTimeZone()),
                new SettingsRequest.Reconciliation(
                        new SettingsRequest.Criteria(
                                preferences.isMatchAccountId(),
                                preferences.isMatchAmount(),
                                preferences.isMatchCurrency(),
                                preferences.isMatchDate()),
                        preferences.getDateToleranceDays(),
                        preferences.getAmountTolerance()),
                new SettingsRequest.Notifications(
                        preferences.isNotifyProcessingCompleted(),
                        preferences.isNotifyReconciliationCompleted(),
                        preferences.isNotifyProcessingFailures()),
                new AuthUserResponse(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getRole(),
                        user.getCreatedAt()));
    }
}
