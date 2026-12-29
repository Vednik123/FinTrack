package com.fintrack.dto;

import java.util.List;

/**
 * One filtered page of transactions and its total matching row count.
 */
public record TransactionPageResponse(
        List<WorkspaceTransactionResponse> items,
        long total) {
    public TransactionPageResponse {
        items = List.copyOf(items);
    }
}
