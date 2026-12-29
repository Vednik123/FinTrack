
package com.fintrack.controller;

import com.fintrack.dto.CreateTransactionRequest;
import com.fintrack.dto.TransactionResponse;
import com.fintrack.dto.TransactionPageResponse;
import com.fintrack.entity.Transaction;
import com.fintrack.enums.TransactionType;
import com.fintrack.exception.ResourceNotFoundException;
import com.fintrack.mapper.TransactionMapper;
import com.fintrack.service.TransactionService;
import com.fintrack.service.CurrentUser;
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
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.UUID;

/**
 * REST controller for registering and retrieving financial transactions.
 */
@Path("/api/transactions")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Transactions", description = "Register and query financial transactions")
public class TransactionController {

    private final TransactionService transactionService;
    private final TransactionMapper transactionMapper;
    private final CurrentUser currentUser;

    @Inject
    public TransactionController(
            TransactionService transactionService,
            TransactionMapper transactionMapper,
            CurrentUser currentUser) {
        this.transactionService = transactionService;
        this.transactionMapper = transactionMapper;
        this.currentUser = currentUser;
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
                currentUser.id(),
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
    @Operation(summary = "Search and page transactions across the account workspace")
    public TransactionPageResponse getAllTransactions(
            @QueryParam("search") String search,
            @QueryParam("source") String sourceValue,
            @QueryParam("status") String statusValue,
            @QueryParam("from") String fromValue,
            @QueryParam("to") String toValue,
            @QueryParam("sort") String sortValue,
            @QueryParam("direction") String directionValue,
            @QueryParam("limit") Integer limitValue,
            @QueryParam("offset") Integer offsetValue) {
        TransactionType source = EnumParameterParser.parse(
                sourceValue, TransactionType.class, "source");
        String status = parseStatus(statusValue);
        String sort = parseSort(sortValue);
        LocalDate from = parseDate(fromValue, "from");
        LocalDate to = parseDate(toValue, "to");
        if (from != null && to != null && from.isAfter(to)) {
            throw new com.fintrack.exception.BadRequestException(
                    "from must be on or before to");
        }
        int limit = limitValue == null ? 10 : limitValue;
        int offset = offsetValue == null ? 0 : offsetValue;
        Pagination pagination = Pagination.from(limit, offset);
        boolean descending = directionValue == null
                || directionValue.equalsIgnoreCase("desc");
        if (directionValue != null
                && !directionValue.equalsIgnoreCase("asc")
                && !directionValue.equalsIgnoreCase("desc")) {
            throw new com.fintrack.exception.BadRequestException(
                    "direction must be asc or desc");
        }
        return transactionService.getWorkspaceTransactions(
                currentUser.id(),
                search,
                source,
                status,
                from,
                to,
                sort,
                descending,
                pagination);
    }

    private String parseStatus(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        if (value.equalsIgnoreCase("PENDING")) {
            return "PENDING";
        }
        return EnumParameterParser.parse(
                value, com.fintrack.enums.ReconciliationStatus.class, "status").name();
    }

    private String parseSort(String value) {
        if (value == null || value.isBlank()) {
            return "date";
        }
        return switch (value) {
            case "date", "amount", "accountId", "id" -> value;
            default -> throw new com.fintrack.exception.BadRequestException(
                    "sort must be date, amount, accountId, or id");
        };
    }

    private LocalDate parseDate(String value, String parameter) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException exception) {
            throw new com.fintrack.exception.BadRequestException(
                    parameter + " must use yyyy-MM-dd format");
        }
    }

    @GET
    @Path("/{transactionId}")
    @Operation(summary = "Get a transaction by UUID")
    public Response getTransactionById(
            @PathParam("transactionId") String transactionIdValue) {
        UUID transactionId =
                UuidParameterParser.parse(transactionIdValue, "transactionId");

        Transaction transaction = transactionService
                .getTransactionById(transactionId, currentUser.id())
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
                fileId, currentUser.id(), transactionType, pagination);

        List<TransactionResponse> responses = transactions.stream()
                .map(transactionMapper::toResponse)
                .toList();

        Response.ResponseBuilder response = Response.ok(responses);
        if (pagination.requested()) {
            response = pagination.addHeaders(
                    response,
                    transactionService.countTransactionsByFileId(
                            fileId, transactionType, currentUser.id()));
        }
        return response.build();
    }
}
