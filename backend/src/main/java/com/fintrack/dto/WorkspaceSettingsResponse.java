package com.fintrack.dto;

import java.math.BigDecimal;

/**
 * Current account settings returned to the frontend workspace.
 */
public record WorkspaceSettingsResponse(
        SettingsRequest.General general,
        SettingsRequest.Reconciliation reconciliation,
        SettingsRequest.Notifications notifications,
        AuthUserResponse profile) {
}
