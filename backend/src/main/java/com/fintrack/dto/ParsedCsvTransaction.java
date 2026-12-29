package com.fintrack.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Holds a validated transaction row parsed from an uploaded CSV file.
 *
 * @param rowNumber one-based CSV record number, including the header row
 * @param transactionReference source transaction reference
 * @param accountNumber account associated with the transaction
 * @param amount signed transaction amount
 * @param currency three-letter uppercase currency code
 * @param transactionDate ISO-8601 transaction date
 * @param description optional transaction description
 */
public record ParsedCsvTransaction(
        long rowNumber,
        String transactionReference,
        String accountNumber,
        BigDecimal amount,
        String currency,
        LocalDate transactionDate,
        String description) {
}
