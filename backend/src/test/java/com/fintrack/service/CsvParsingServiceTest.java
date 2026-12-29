package com.fintrack.service;

import com.fintrack.dto.CsvParseResult;
import com.fintrack.dto.CsvRowError;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Verifies header normalization, UTF-8 handling, and row-level CSV validation.
 */
class CsvParsingServiceTest {

    @TempDir
    Path temporaryDirectory;

    private final CsvParsingService parser = new CsvParsingService();

    @Test
    void parsesBomQuotedDescriptionsAndSignedAmounts() throws IOException {
        Path csv = writeCsv(
                "\uFEFFTransaction Reference,account_number,AMOUNT,Currency,"
                        + "transaction-date,Description\n"
                        + "R-1,ACC-1,100.0000,USD,2026-10-01,\"Payment, café\"\n"
                        + "R-2,ACC-2,-2.50,EUR,2026-10-02,Refund\n"
                        + ",,,,,\n");

        CsvParseResult result = parser.parse(csv);

        assertTrue(result.isValid());
        assertEquals(2, result.transactions().size());
        assertEquals("Payment, café", result.transactions().getFirst().description());
        assertEquals("-2.5000", result.transactions().get(1).amount().toPlainString());
    }

    @Test
    void reportsDuplicateAndMissingHeaders() throws IOException {
        Path csv = writeCsv(
                "transactionReference,accountNumber,amount,currency,amount\n"
                        + "R-1,ACC-1,10,USD,extra\n");

        CsvParseResult result = parser.parse(csv);

        assertFalse(result.isValid());
        assertTrue(result.errors().stream().anyMatch(error ->
                error.rowNumber() == 1
                        && error.message().contains("Duplicate header")));
        assertTrue(result.errors().stream().anyMatch(error ->
                error.column().equals("transactiondate")
                        && error.message().contains("missing")));
    }

    @Test
    void returnsErrorsForInvalidRowsAndDoesNotKeepPartialRows() throws IOException {
        Path csv = writeCsv(
                "transactionReference,accountNumber,amount,currency,"
                        + "transactionDate,description\n"
                        + "R-1,,not-money,usd,10/01/2026,invalid\n"
                        + "R-2,ACC-2,10.00,USD,2026-10-02\n"
                        + " , , , , , \n");

        CsvParseResult result = parser.parse(csv);

        assertFalse(result.isValid());
        assertTrue(result.transactions().isEmpty());
        assertTrue(result.errors().stream().anyMatch(error ->
                error.rowNumber() == 2 && error.column().equals("amount")));
        assertTrue(result.errors().stream().anyMatch(error ->
                error.rowNumber() == 2 && error.column().equals("currency")));
        assertTrue(result.errors().stream().anyMatch(error ->
                error.rowNumber() == 2 && error.column().equals("transactionDate")));
        assertTrue(result.errors().stream().anyMatch(error ->
                error.rowNumber() == 3 && error.column().equals("record")));
    }

    @Test
    void rejectsEmptyFilesAndZeroAmounts() throws IOException {
        Path empty = writeCsv("");
        CsvParseResult emptyResult = parser.parse(empty);
        assertFalse(emptyResult.isValid());
        assertEquals(1, emptyResult.errors().getFirst().rowNumber());

        Path zero = writeCsv(
                "transactionReference,accountNumber,amount,currency,transactionDate\n"
                        + "R-1,ACC-1,0.000,USD,2026-10-01\n");
        CsvParseResult zeroResult = parser.parse(zero);
        assertTrue(zeroResult.errors().stream().anyMatch(error ->
                error.column().equals("amount")));

        Path excessScale = writeCsv(
                "transactionReference,accountNumber,amount,currency,transactionDate\n"
                        + "R-1,ACC-1,1.00000,USD,2026-10-01\n");
        CsvParseResult excessScaleResult = parser.parse(excessScale);
        assertTrue(excessScaleResult.errors().stream().anyMatch(error ->
                error.column().equals("amount")));
    }

    @Test
    void reportsMalformedCsvHeadersAndRecordsAsValidationErrors() throws IOException {
        CsvParseResult malformedHeader = parser.parse(writeCsv(
                "\"transactionReference,accountNumber,amount,currency,transactionDate\n"
                        + "R-1,ACC-1,10,USD,2026-10-01\n"));
        assertFalse(malformedHeader.isValid());
        assertTrue(malformedHeader.errors().stream().anyMatch(error ->
                error.rowNumber() == 1 && error.column().equals("record")));

        CsvParseResult malformedRecord = parser.parse(writeCsv(
                "transactionReference,accountNumber,amount,currency,transactionDate\n"
                        + "\"R-1,ACC-1,10,USD,2026-10-01"));
        assertFalse(malformedRecord.isValid());
        assertTrue(malformedRecord.errors().stream().anyMatch(error ->
                error.rowNumber() == 2 && error.column().equals("record")));
    }

    @Test
    void parsesLargeFilesWithoutDroppingRows() throws IOException {
        StringBuilder csv = new StringBuilder(
                "transactionReference,accountNumber,amount,currency,transactionDate\n");
        for (int row = 1; row <= 10_000; row++) {
            csv.append("REF-").append(row)
                    .append(",ACC-1,1.00,USD,2026-10-01\n");
        }

        CsvParseResult result = parser.parse(writeCsv(csv.toString()));

        assertTrue(result.isValid());
        assertEquals(10_000, result.transactions().size());
    }

    private Path writeCsv(String content) throws IOException {
        Path csv = temporaryDirectory.resolve("transactions.csv");
        Files.writeString(csv, content);
        return csv;
    }
}
