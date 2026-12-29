package com.fintrack.controller;

import com.fintrack.dto.DashboardResponse;
import com.fintrack.exception.BadRequestException;
import com.fintrack.service.CurrentUser;
import com.fintrack.service.DashboardService;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;

/**
 * Exposes actual account-scoped dashboard and report aggregates.
 */
@Path("/api/dashboard")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
public class DashboardController {

    private final DashboardService dashboardService;
    private final CurrentUser currentUser;

    @Inject
    public DashboardController(
            DashboardService dashboardService,
            CurrentUser currentUser) {
        this.dashboardService = dashboardService;
        this.currentUser = currentUser;
    }

    @GET
    public DashboardResponse get(@QueryParam("days") Integer days) {
        int window = days == null ? 14 : days;
        if (window < 1 || window > 90) {
            throw new BadRequestException("days must be between 1 and 90");
        }
        return dashboardService.get(currentUser.id(), window);
    }
}
