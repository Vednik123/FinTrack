package com.fintrack.controller;

import com.fintrack.dto.SettingsRequest;
import com.fintrack.dto.WorkspaceSettingsResponse;
import com.fintrack.service.CurrentUser;
import com.fintrack.service.UserPreferencesService;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

/**
 * Exposes authenticated account preference operations.
 */
@Path("/api/settings")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class SettingsController {

    private final UserPreferencesService preferencesService;
    private final CurrentUser currentUser;

    @Inject
    public SettingsController(
            UserPreferencesService preferencesService,
            CurrentUser currentUser) {
        this.preferencesService = preferencesService;
        this.currentUser = currentUser;
    }

    @GET
    public WorkspaceSettingsResponse get() {
        return preferencesService.get(currentUser.id());
    }

    @PUT
    public WorkspaceSettingsResponse update(@Valid SettingsRequest request) {
        return preferencesService.update(currentUser.id(), request);
    }
}
