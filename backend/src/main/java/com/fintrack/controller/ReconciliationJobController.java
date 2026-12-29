
package com.fintrack.controller;

import com.fintrack.dto.CreateJobRequest;
import com.fintrack.dto.JobResponse;
import com.fintrack.entity.ReconciliationJob;
import com.fintrack.enums.JobStatus;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.mapper.ReconciliationJobMapper;
import com.fintrack.service.ReconciliationJobService;
import com.fintrack.util.EnumParameterParser;
import com.fintrack.util.UuidParameterParser;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for creating and retrieving reconciliation jobs.
 */
@Path("/api/jobs")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Jobs", description = "Create, filter, and retrieve reconciliation jobs")
public class ReconciliationJobController {

    private final ReconciliationJobService jobService;
    private final ReconciliationJobMapper jobMapper;

    @Inject
    public ReconciliationJobController(
            ReconciliationJobService jobService,
            ReconciliationJobMapper jobMapper) {
        this.jobService = jobService;
        this.jobMapper = jobMapper;
    }

    @POST
    @Operation(summary = "Create a reconciliation job")
    public Response createJob(@Valid CreateJobRequest request) {

        ReconciliationJob job =
                jobService.createJob(request.getJobName());

        JobResponse response = jobMapper.toResponse(job);

        return Response.status(Response.Status.CREATED)
                .entity(response)
                .build();
    }

    @GET
    @Operation(summary = "List jobs, optionally filtered by status")
    public Response getAllJobs(
            @QueryParam("status") String statusValue) {
        JobStatus status = EnumParameterParser.parse(
                statusValue, JobStatus.class, "status");

        List<ReconciliationJob> jobs;

        if (status != null) {
            jobs = jobService.getJobsByStatus(status);
        } else {
            jobs = jobService.getAllJobs();
        }

        List<JobResponse> responses = jobs.stream()
                .map(jobMapper::toResponse)
                .toList();

        return Response.ok(responses).build();
    }

    @GET
    @Path("/{jobId}")
    @Operation(summary = "Get a reconciliation job by UUID")
    public Response getJobById(@PathParam("jobId") String jobIdValue) {
        UUID jobId = UuidParameterParser.parse(jobIdValue, "jobId");
        ReconciliationJob job = jobService.getJobById(jobId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Reconciliation job not found"));
        return Response.ok(jobMapper.toResponse(job)).build();
    }
}
