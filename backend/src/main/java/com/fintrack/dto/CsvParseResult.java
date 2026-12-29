package com.fintrack.dto;

import java.util.List;

/**
 * Contains successfully parsed rows and all validation errors found in a CSV.
 *
 * @param transactions valid rows; the caller must not import them if errors exist
 * @param errors row-level and header-level validation errors
 */
public record CsvParseResult(
        List<ParsedCsvTransaction> transactions,
        List<CsvRowError> errors) {

    public CsvParseResult {
        transactions = List.copyOf(transactions);
        errors = List.copyOf(errors);
    }

    public boolean isValid() {
        return errors.isEmpty();
    }
}
