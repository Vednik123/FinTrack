package com.fintrack.controller;

import com.fintrack.dto.DiscrepancyResponse;
import com.fintrack.dto.UpdateDiscrepancyRequest;
import com.fintrack.enums.DiscrepancyStatus;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.service.CurrentUser;
import com.fintrack.service.DiscrepancyService;
import com.fintrack.util.EnumParameterParser;
import com.fintrack.util.UuidParameterParser;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;

import java.util.List;

/**
 * Exposes account-scoped discrepancy review operations.
 */
@Path("/api/discrepancies")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class DiscrepancyController {

    private final DiscrepancyService discrepancyService;
    private final CurrentUser currentUser;

    @Inject
    public DiscrepancyController(
            DiscrepancyService discrepancyService,
            CurrentUser currentUser) {
        this.discrepancyService = discrepancyService;
        this.currentUser = currentUser;
    }

    @GET
    public List<DiscrepancyResponse> list(
            @QueryParam("status") String statusValue,
            @QueryParam("type") String typeValue,
            @QueryParam("search") String search) {
        return discrepancyService.list(
                currentUser.id(),
                EnumParameterParser.parse(statusValue, DiscrepancyStatus.class, "status"),
                EnumParameterParser.parse(typeValue, ReconciliationStatus.class, "type"),
                search);
    }

    @PATCH
    @Path("/{discrepancyId}")
    public DiscrepancyResponse update(
            @PathParam("discrepancyId") String discrepancyIdValue,
            @Valid UpdateDiscrepancyRequest request) {
        return discrepancyService.update(
                UuidParameterParser.parse(discrepancyIdValue, "discrepancyId"),
                currentUser.id(),
                request.status(),
                request.resolutionNote());
    }
}
