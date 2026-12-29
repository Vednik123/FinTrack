
package com.fintrack.controller;

import com.fintrack.dto.CreateTransactionRequest;
import com.fintrack.dto.TransactionResponse;
import com.fintrack.entity.Transaction;
import com.fintrack.enums.TransactionType;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.mapper.TransactionMapper;
import com.fintrack.service.TransactionService;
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

import java.util.List;
import java.util.UUID;

/**
 * REST controller for registering and retrieving financial transactions.
 */
@Path("/api/transactions")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Transactions", description = "Register and query financial transactions")
public class TransactionController {

    private final TransactionService transactionService;
    private final TransactionMapper transactionMapper;

    @Inject
    public TransactionController(
            TransactionService transactionService,
            TransactionMapper transactionMapper) {
        this.transactionService = transactionService;
        this.transactionMapper = transactionMapper;
    }

    @POST
    @Path("/files/{fileId}")
    @Operation(summary = "Register a manually supplied transaction")
    public Response createTransaction(
            @PathParam("fileId") String fileIdValue,
            @Valid CreateTransactionRequest request) {
        UUID fileId = UuidParameterParser.parse(fileIdValue, "fileId");

        Transaction transaction = transactionService.createTransaction(
                fileId,
                request.getTransactionReference(),
                request.getAccountNumber(),
                request.getAmount(),
                request.getCurrency(),
                request.getTransactionDate(),
                request.getDescription(),
                request.getTransactionType()
        );

        TransactionResponse response =
                transactionMapper.toResponse(transaction);

        return Response.status(Response.Status.CREATED)
                .entity(response)
                .build();
    }

    @GET
    @Path("/{transactionId}")
    @Operation(summary = "Get a transaction by UUID")
    public Response getTransactionById(
            @PathParam("transactionId") String transactionIdValue) {
        UUID transactionId =
                UuidParameterParser.parse(transactionIdValue, "transactionId");

        Transaction transaction = transactionService
                .getTransactionById(transactionId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Transaction not found"));
        return Response.ok(transactionMapper.toResponse(transaction)).build();
    }

    @GET
    @Path("/files/{fileId}")
    @Operation(summary = "List transactions for a file")
    public Response getTransactionsByFileId(
            @PathParam("fileId") String fileIdValue,
            @QueryParam("type") String transactionTypeValue,
            @QueryParam("limit") Integer limit,
            @QueryParam("offset") Integer offset) {
        UUID fileId = UuidParameterParser.parse(fileIdValue, "fileId");
        TransactionType transactionType = EnumParameterParser.parse(
                transactionTypeValue, TransactionType.class, "type");
        Pagination pagination = Pagination.from(limit, offset);
        List<Transaction> transactions = transactionService.getTransactionsByFileId(
                fileId, transactionType, pagination);

        List<TransactionResponse> responses = transactions.stream()
                .map(transactionMapper::toResponse)
                .toList();

        Response.ResponseBuilder response = Response.ok(responses);
        if (pagination.requested()) {
            response = pagination.addHeaders(
                    response,
                    transactionService.countTransactionsByFileId(
                            fileId, transactionType));
        }
        return response.build();
    }
}
