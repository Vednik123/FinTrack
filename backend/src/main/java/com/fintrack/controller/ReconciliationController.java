
package com.fintrack.controller;

import com.fintrack.dto.JobResponse;
import com.fintrack.dto.ReconciliationStatisticsResponse;
import com.fintrack.dto.ReconciliationResultResponse;
import com.fintrack.dto.SettingsRequest;
import com.fintrack.entity.ReconciliationJob;
import com.fintrack.entity.ReconciliationResult;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.mapper.ReconciliationJobMapper;
import com.fintrack.mapper.ReconciliationResultMapper;
import com.fintrack.service.ReconciliationService;
import com.fintrack.service.CurrentUser;
import com.fintrack.service.UserPreferencesService;
import com.fintrack.util.EnumParameterParser;
import com.fintrack.util.Pagination;
import com.fintrack.util.UuidParameterParser;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import io.quarkus.security.Authenticated;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for starting reconciliation jobs
 * and retrieving their reconciliation results.
 */
@Path("/api/reconciliation")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Reconciliation", description = "Execute jobs and query reconciliation results")
public class ReconciliationController {

    private final ReconciliationService reconciliationService;
    private final ReconciliationJobMapper jobMapper;
    private final ReconciliationResultMapper resultMapper;
    private final CurrentUser currentUser;
    private final UserPreferencesService preferencesService;

    @Inject
    public ReconciliationController(
            ReconciliationService reconciliationService,
            ReconciliationJobMapper jobMapper,
            ReconciliationResultMapper resultMapper,
            CurrentUser currentUser,
            UserPreferencesService preferencesService) {

        this.reconciliationService = reconciliationService;
        this.jobMapper = jobMapper;
        this.resultMapper = resultMapper;
        this.currentUser = currentUser;
        this.preferencesService = preferencesService;
    }

    @POST
    @Path("/{jobId}/start")
    @Consumes(MediaType.WILDCARD)
    @Operation(summary = "Run a queued reconciliation job synchronously")
    public Response startJob(
            @PathParam("jobId") String jobIdValue,
            @Valid SettingsRequest.Reconciliation options) {
        UUID jobId = UuidParameterParser.parse(jobIdValue, "jobId");
        SettingsRequest.Reconciliation matchingOptions = options == null
                ? preferencesService.get(currentUser.id()).reconciliation()
                : options;

        ReconciliationJob job =
                reconciliationService.startJob(
                        jobId, currentUser.id(), matchingOptions);

        JobResponse response = jobMapper.toResponse(job);

        return Response.ok(response).build();
    }

    @GET
    @Path("/{jobId}/results")
    @Operation(summary = "List reconciliation results for a job")
    public Response getResultsByJobId(
            @PathParam("jobId") String jobIdValue,
            @QueryParam("status") String statusValue,
            @QueryParam("limit") Integer limit,
            @QueryParam("offset") Integer offset) {
        UUID jobId = UuidParameterParser.parse(jobIdValue, "jobId");
        ReconciliationStatus status = EnumParameterParser.parse(
                statusValue, ReconciliationStatus.class, "status");
        Pagination pagination = Pagination.from(limit, offset);
        List<ReconciliationResult> results =
                reconciliationService.getResultsByJobId(
                        jobId, currentUser.id(), status, pagination);

        List<ReconciliationResultResponse> responses =
                results.stream()
                        .map(resultMapper::toResponse)
                        .toList();

        Response.ResponseBuilder response = Response.ok(responses);
        if (pagination.requested()) {
            response = pagination.addHeaders(
                    response,
                    reconciliationService.countResultsByJobId(
                            jobId, status, currentUser.id()));
        }
        return response.build();
    }

    @GET
    @Path("/{jobId}/statistics")
    @Operation(summary = "Get reconciliation counts by outcome")
    public Response getStatistics(@PathParam("jobId") String jobIdValue) {
        UUID jobId = UuidParameterParser.parse(jobIdValue, "jobId");
        ReconciliationStatisticsResponse response =
                reconciliationService.getStatistics(jobId, currentUser.id());
        return Response.ok(response).build();
    }
}
