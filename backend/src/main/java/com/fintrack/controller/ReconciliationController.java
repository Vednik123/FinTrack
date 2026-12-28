
package com.fintrack.controller;

import com.fintrack.dto.JobResponse;
import com.fintrack.dto.ReconciliationResultResponse;
import com.fintrack.entity.ReconciliationJob;
import com.fintrack.entity.ReconciliationResult;
import com.fintrack.enums.ReconciliationStatus;
import com.fintrack.mapper.ReconciliationJobMapper;
import com.fintrack.mapper.ReconciliationResultMapper;
import com.fintrack.service.ReconciliationService;

import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for starting reconciliation jobs
 * and retrieving their reconciliation results.
 */
@Path("/api/reconciliation")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ReconciliationController {

    private final ReconciliationService reconciliationService;
    private final ReconciliationJobMapper jobMapper;
    private final ReconciliationResultMapper resultMapper;

    @Inject
    public ReconciliationController(
            ReconciliationService reconciliationService,
            ReconciliationJobMapper jobMapper,
            ReconciliationResultMapper resultMapper) {

        this.reconciliationService = reconciliationService;
        this.jobMapper = jobMapper;
        this.resultMapper = resultMapper;
    }

    @POST
    @Path("/{jobId}/start")
    public Response startJob(@PathParam("jobId") UUID jobId) {

        ReconciliationJob job =
                reconciliationService.startJob(jobId);

        JobResponse response = jobMapper.toResponse(job);

        return Response.ok(response).build();
    }

    @GET
    @Path("/{jobId}/results")
    public Response getResultsByJobId(
            @PathParam("jobId") UUID jobId,
            @QueryParam("status") ReconciliationStatus status) {

        List<ReconciliationResult> results;

        if (status != null) {
            results = reconciliationService
                    .getResultsByJobIdAndStatus(jobId, status);
        } else {
            results = reconciliationService.getResultsByJobId(jobId);
        }

        List<ReconciliationResultResponse> responses =
                results.stream()
                        .map(resultMapper::toResponse)
                        .toList();

        return Response.ok(responses).build();
    }
}
