
package com.fintrack.controller;

import com.fintrack.dto.CreateTransactionRequest;
import com.fintrack.dto.TransactionResponse;
import com.fintrack.entity.Transaction;
import com.fintrack.enums.TransactionType;
import com.fintrack.mapper.TransactionMapper;
import com.fintrack.service.TransactionService;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for registering and retrieving financial transactions.
 */
@Path("/api/transactions")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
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
    public Response createTransaction(
            @PathParam("fileId") UUID fileId,
            @Valid CreateTransactionRequest request) {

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
    public Response getTransactionById(
            @PathParam("transactionId") UUID transactionId) {

        return transactionService.getTransactionById(transactionId)
                .map(transaction -> Response.ok(
                        transactionMapper.toResponse(transaction)).build())
                .orElseGet(() ->
                        Response.status(Response.Status.NOT_FOUND)
                                .entity("Transaction not found")
                                .build());
    }

    @GET
    @Path("/files/{fileId}")
    public Response getTransactionsByFileId(
            @PathParam("fileId") UUID fileId,
            @QueryParam("type") TransactionType transactionType) {

        List<Transaction> transactions;

        if (transactionType != null) {
            transactions =
                    transactionService.getTransactionsByFileIdAndType(
                            fileId, transactionType);
        } else {
            transactions =
                    transactionService.getTransactionsByFileId(fileId);
        }

        List<TransactionResponse> responses = transactions.stream()
                .map(transactionMapper::toResponse)
                .toList();

        return Response.ok(responses).build();
    }
}
