package com.fintrack.service;

import com.fintrack.dto.CsvParseResult;
import com.fintrack.dto.CsvRowError;
import com.fintrack.dto.ParsedCsvTransaction;

import jakarta.enterprise.context.ApplicationScoped;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PushbackReader;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Parses UTF-8 transaction CSV files and reports every detectable header or row error.
 *
 * Supported headers are transactionReference, accountNumber, amount, currency,
 * transactionDate, and optional description. Header matching ignores case and
 * punctuation, so camelCase, spaces, underscores, and hyphens are equivalent.
 */
@ApplicationScoped
public class CsvParsingService {

    private static final List<String> REQUIRED_HEADERS = List.of(
            "transactionreference",
            "accountnumber",
            "amount",
            "currency",
            "transactiondate");
    private static final Set<String> ALLOWED_HEADERS = Set.of(
            "transactionreference",
            "accountnumber",
            "amount",
            "currency",
            "transactiondate",
            "description");
    private static final Pattern AMOUNT_PATTERN =
            Pattern.compile("[+-]?\\d+(?:\\.\\d{1,4})?");
    private static final Pattern CURRENCY_PATTERN = Pattern.compile("[A-Z]{3}");

    /**
     * Parses one file without persisting transactions.
     *
     * @param path stored CSV path
     * @return parsed rows and validation errors
     */
    public CsvParseResult parse(Path path) {
        List<ParsedCsvTransaction> transactions = new ArrayList<>();
        List<CsvRowError> errors = new ArrayList<>();
        long lastRecordNumber = 0;

        try (PushbackReader reader = openUtf8Reader(path);
                CSVParser parser = CSVFormat.DEFAULT.builder()
                        .setIgnoreEmptyLines(false)
                        .setTrim(false)
                        .get()
                        .parse(reader)) {
            var records = parser.iterator();
            if (!records.hasNext()) {
                return new CsvParseResult(
                        transactions,
                        List.of(new CsvRowError(1, "headers", "CSV file is empty")));
            }

            CSVRecord header = records.next();
            lastRecordNumber = header.getRecordNumber();
            Map<String, Integer> headerIndexes = readHeaders(header, errors);
            if (!errors.isEmpty()) {
                return new CsvParseResult(transactions, errors);
            }

            while (records.hasNext()) {
                CSVRecord record = records.next();
                lastRecordNumber = record.getRecordNumber();
                if (isBlankRecord(record)) {
                    continue;
                }
                parseRecord(record, headerIndexes, transactions, errors);
            }
        } catch (UncheckedIOException exception) {
            errors.add(new CsvRowError(
                    lastRecordNumber + 1,
                    "record",
                    "Malformed CSV record"));
        } catch (IllegalStateException exception) {
            if (!(exception.getCause() instanceof IOException)) {
                throw exception;
            }
            errors.add(new CsvRowError(
                    lastRecordNumber + 1,
                    "record",
                    "Malformed CSV record"));
        } catch (IOException exception) {
            errors.add(new CsvRowError(
                    1,
                    "file",
                    "File is not a readable UTF-8 CSV"));
        }

        return new CsvParseResult(transactions, errors);
    }

    private PushbackReader openUtf8Reader(Path path) throws IOException {
        var decoder = StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT);
        PushbackReader reader = new PushbackReader(
                new BufferedReader(new InputStreamReader(
                        Files.newInputStream(path), decoder)),
                1);
        int firstCharacter = reader.read();
        if (firstCharacter != -1 && firstCharacter != '\uFEFF') {
            reader.unread(firstCharacter);
        }
        return reader;
    }

    private Map<String, Integer> readHeaders(
            CSVRecord header,
            List<CsvRowError> errors) {
        Map<String, Integer> indexes = new HashMap<>();
        Set<String> seen = new HashSet<>();

        for (int index = 0; index < header.size(); index++) {
            String value = header.get(index);
            String normalized = normalizeHeader(value);
            if (normalized.isEmpty()) {
                errors.add(new CsvRowError(
                        1, "headers", "Header names cannot be blank"));
                continue;
            }
            if (!seen.add(normalized)) {
                errors.add(new CsvRowError(
                        1, value.trim(), "Duplicate header after normalization"));
                continue;
            }
            if (!ALLOWED_HEADERS.contains(normalized)) {
                errors.add(new CsvRowError(
                        1, value.trim(), "Unsupported CSV header"));
                continue;
            }
            indexes.put(normalized, index);
        }

        for (String requiredHeader : REQUIRED_HEADERS) {
            if (!indexes.containsKey(requiredHeader)) {
                errors.add(new CsvRowError(
                        1, requiredHeader, "Required header is missing"));
            }
        }

        return indexes;
    }

    private void parseRecord(
            CSVRecord record,
            Map<String, Integer> indexes,
            List<ParsedCsvTransaction> transactions,
            List<CsvRowError> errors) {
        int errorCountBeforeRow = errors.size();
        long rowNumber = record.getRecordNumber();

        if (record.size() != indexes.size()) {
            errors.add(new CsvRowError(
                    rowNumber,
                    "record",
                    "Record has " + record.size()
                            + " fields; expected " + indexes.size()));
            return;
        }

        String reference = requiredValue(
                record, indexes, "transactionreference", "transactionReference", rowNumber, errors);
        String account = requiredValue(
                record, indexes, "accountnumber", "accountNumber", rowNumber, errors);
        String amountValue = requiredValue(
                record, indexes, "amount", "amount", rowNumber, errors);
        String currency = requiredValue(
                record, indexes, "currency", "currency", rowNumber, errors);
        String dateValue = requiredValue(
                record, indexes, "transactiondate", "transactionDate", rowNumber, errors);

        validateLength(reference, 100, "transactionReference", rowNumber, errors);
        validateLength(account, 50, "accountNumber", rowNumber, errors);
        if (currency != null && !CURRENCY_PATTERN.matcher(currency).matches()) {
            errors.add(new CsvRowError(
                    rowNumber,
                    "currency",
                    "Currency must be a three-letter uppercase code"));
        }

        BigDecimal amount = parseAmount(amountValue, rowNumber, errors);
        LocalDate transactionDate = parseDate(dateValue, rowNumber, errors);
        String description = optionalValue(
                record, indexes, "description");
        validateLength(description, 500, "description", rowNumber, errors);

        if (errors.size() == errorCountBeforeRow) {
            transactions.add(new ParsedCsvTransaction(
                    rowNumber,
                    reference,
                    account,
                    amount,
                    currency,
                    transactionDate,
                    description));
        }
    }

    private String requiredValue(
            CSVRecord record,
            Map<String, Integer> indexes,
            String key,
            String label,
            long rowNumber,
            List<CsvRowError> errors) {
        Integer index = indexes.get(key);
        if (index == null || index >= record.size()) {
            errors.add(new CsvRowError(
                    rowNumber, label, "Value is required"));
            return null;
        }

        String value = record.get(index).trim();
        if (value.isEmpty()) {
            errors.add(new CsvRowError(
                    rowNumber, label, "Value is required"));
            return null;
        }
        return value;
    }

    private String optionalValue(
            CSVRecord record,
            Map<String, Integer> indexes,
            String key) {
        Integer index = indexes.get(key);
        if (index == null || index >= record.size()) {
            return null;
        }
        String value = record.get(index);
        return value.isBlank() ? null : value;
    }

    private BigDecimal parseAmount(
            String value,
            long rowNumber,
            List<CsvRowError> errors) {
        if (value == null) {
            return null;
        }
        if (!AMOUNT_PATTERN.matcher(value).matches()) {
            errors.add(new CsvRowError(
                    rowNumber,
                    "amount",
                    "Amount must be a non-zero decimal with at most four fractional digits"));
            return null;
        }
        try {
            BigDecimal amount = new BigDecimal(value)
                    .setScale(4, RoundingMode.UNNECESSARY);
            if (amount.signum() == 0) {
                errors.add(new CsvRowError(
                        rowNumber, "amount", "Amount must not be zero"));
                return null;
            }
            if (amount.precision() > 19) {
                errors.add(new CsvRowError(
                        rowNumber,
                        "amount",
                        "Amount exceeds the supported precision"));
                return null;
            }
            return amount;
        } catch (NumberFormatException | ArithmeticException exception) {
            errors.add(new CsvRowError(
                    rowNumber,
                    "amount",
                    "Amount must be a non-zero decimal with at most four fractional digits"));
            return null;
        }
    }

    private LocalDate parseDate(
            String value,
            long rowNumber,
            List<CsvRowError> errors) {
        if (value == null) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException exception) {
            errors.add(new CsvRowError(
                    rowNumber,
                    "transactionDate",
                    "Date must use ISO format yyyy-MM-dd"));
            return null;
        }
    }

    private void validateLength(
            String value,
            int maximum,
            String column,
            long rowNumber,
            List<CsvRowError> errors) {
        if (value != null && value.length() > maximum) {
            errors.add(new CsvRowError(
                    rowNumber,
                    column,
                    column + " cannot exceed " + maximum + " characters"));
        }
    }

    private boolean isBlankRecord(CSVRecord record) {
        if (record.size() == 0) {
            return true;
        }
        for (String value : record) {
            if (value != null && !value.isBlank()) {
                return false;
            }
        }
        return true;
    }

    private String normalizeHeader(String header) {
        return header.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");
    }
}
