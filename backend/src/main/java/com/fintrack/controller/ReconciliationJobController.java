
package com.fintrack.controller;

import com.fintrack.dto.CreateJobRequest;
import com.fintrack.dto.JobResponse;
import com.fintrack.entity.ReconciliationJob;
import com.fintrack.enums.JobStatus;
import com.fintrack.mapper.ReconciliationJobMapper;
import com.fintrack.service.ReconciliationJobService;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for creating and retrieving reconciliation jobs.
 */
@Path("/api/jobs")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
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
    public Response createJob(@Valid CreateJobRequest request) {

        ReconciliationJob job =
                jobService.createJob(request.getJobName());

        JobResponse response = jobMapper.toResponse(job);

        return Response.status(Response.Status.CREATED)
                .entity(response)
                .build();
    }

    @GET
    public Response getAllJobs(
            @QueryParam("status") JobStatus status) {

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
    public Response getJobById(@PathParam("jobId") UUID jobId) {

        return jobService.getJobById(jobId)
                .map(job -> Response.ok(
                        jobMapper.toResponse(job)).build())
                .orElseGet(() ->
                        Response.status(Response.Status.NOT_FOUND)
                                .entity("Reconciliation job not found")
                                .build());
    }
}
