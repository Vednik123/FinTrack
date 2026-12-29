package com.fintrack;

import com.fintrack.entity.UploadedFile;
import com.fintrack.service.LocalFileStorageService;
import com.fintrack.service.UploadedFileService;

import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.response.Response;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import javax.sql.DataSource;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Exercises the persisted upload, validation, import, and reconciliation API flow.
 */
@QuarkusTest
class ReconciliationWorkflowTest {

    @Inject
    DataSource dataSource;

    @Inject
    LocalFileStorageService storageService;

    @Inject
    UploadedFileService fileService;

    private final Set<UUID> createdJobs = new HashSet<>();

    @Test
    void importsValidFilesAndPersistsReconciliationResults() throws IOException {
        UUID jobId = createJob("workflow-" + UUID.randomUUID());

        given()
                .when()
                .post("/api/reconciliation/{jobId}/start", jobId)
                .then()
                .statusCode(409);

        UUID bankFileId = uploadCsv(jobId, "bank.csv", sample("bank.csv"), "BANK");
        UUID internalFileId =
                uploadCsv(jobId, "internal.csv", sample("internal.csv"), "INTERNAL");

        Response metadata = given()
                .when()
                .get("/api/files/{fileId}", bankFileId);
        assertEquals(200, metadata.statusCode());
        assertEquals("BANK", metadata.jsonPath().getString("fileType"));
        assertFalse(metadata.asString().contains("storageKey"));

        given()
                .when()
                .get("/api/jobs/{jobId}/files?type=BANK", jobId)
                .then()
                .statusCode(200)
                .body("size()", is(1));

        Response bankImport = given()
                .when()
                .post("/api/files/{fileId}/validate", bankFileId);
        assertEquals(200, bankImport.statusCode());
        assertEquals("PROCESSED", bankImport.jsonPath().getString("status"));
        assertEquals(3, bankImport.jsonPath().getInt("importedRecordCount"));

        Response internalImport = given()
                .when()
                .post("/api/files/{fileId}/validate", internalFileId);
        assertEquals(200, internalImport.statusCode());
        assertEquals("PROCESSED", internalImport.jsonPath().getString("status"));
        assertEquals(3, internalImport.jsonPath().getInt("importedRecordCount"));

        given()
                .when()
                .get("/api/files/{fileId}/status", bankFileId)
                .then()
                .statusCode(200)
                .body("status", is("PROCESSED"))
                .body("importedRecordCount", is(3));

        given()
                .when()
                .get("/api/transactions/files/{fileId}?type=BANK", bankFileId)
                .then()
                .statusCode(200)
                .body("size()", is(3))
                .body("[0].transactionType", is("BANK"));

        given()
                .when()
                .get("/api/transactions/files/{fileId}?type=BANK&limit=1&offset=1",
                        bankFileId)
                .then()
                .statusCode(200)
                .body("size()", is(1))
                .header("X-Total-Count", is("3"))
                .header("X-Page-Offset", is("1"));

        given()
                .when()
                .post("/api/files/{fileId}/validate", bankFileId)
                .then()
                .statusCode(409);

        given()
                .when()
                .get("/api/jobs/{jobId}", jobId)
                .then()
                .statusCode(200)
                .body("status", is("QUEUED"));

        given()
                .when()
                .get("/api/jobs?status=QUEUED")
                .then()
                .statusCode(200)
                .body("id", org.hamcrest.Matchers.hasItem(jobId.toString()));

        given()
                .when()
                .get("/api/jobs?status=UNKNOWN")
                .then()
                .statusCode(400);

        given()
                .when()
                .get("/api/jobs/{jobId}/files?type=UNKNOWN", jobId)
                .then()
                .statusCode(400);

        Response reconciliation = given()
                .when()
                .post("/api/reconciliation/{jobId}/start", jobId);
        assertEquals(200, reconciliation.statusCode());
        assertEquals("COMPLETED", reconciliation.jsonPath().getString("status"));
        assertEquals(6, reconciliation.jsonPath().getInt("totalTransactions"));
        assertEquals(2, reconciliation.jsonPath().getInt("matchedTransactions"));
        assertEquals(4, reconciliation.jsonPath().getInt("discrepancyCount"));

        given()
                .when()
                .get("/api/reconciliation/{jobId}/results", jobId)
                .then()
                .statusCode(200)
                .body("size()", is(4));

        given()
                .when()
                .get("/api/reconciliation/{jobId}/results?limit=1&offset=1", jobId)
                .then()
                .statusCode(200)
                .body("size()", is(1))
                .header("X-Total-Count", is("4"))
                .header("X-Page-Limit", is("1"));

        given()
                .when()
                .get("/api/reconciliation/{jobId}/results?limit=0", jobId)
                .then()
                .statusCode(400);

        given()
                .when()
                .get("/api/reconciliation/{jobId}/results?status=MATCHED", jobId)
                .then()
                .statusCode(200)
                .body("size()", is(1))
                .body("[0].status", is("MATCHED"));

        given()
                .when()
                .get("/api/reconciliation/{jobId}/results?status=UNKNOWN", jobId)
                .then()
                .statusCode(400);

        given()
                .when()
                .get("/api/reconciliation/{jobId}/statistics", jobId)
                .then()
                .statusCode(200)
                .body("totalTransactions", is(6))
                .body("matchedTransactions", is(2))
                .body("discrepancyCount", is(4))
                .body("resultCounts.MATCHED", is(1));

        given()
                .when()
                .post("/api/reconciliation/{jobId}/start", jobId)
                .then()
                .statusCode(409);

        given()
                .multiPart("file", "late.csv", sample("bank.csv"), "text/csv")
                .multiPart("fileType", "BANK")
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId)
                .then()
                .statusCode(409);

        given()
                .when()
                .get("/api/jobs/not-a-uuid")
                .then()
                .statusCode(400);

        given()
                .when()
                .get("/api/jobs/{jobId}", UUID.randomUUID())
                .then()
                .statusCode(404)
                .body("status", is(404));
    }

    @Test
    void clientFilenameCannotChooseTheStoragePath() throws IOException {
        UUID jobId = createJob("path-" + UUID.randomUUID());
        Response response = given()
                .multiPart(
                        "file",
                        "..\\..\\outside.csv",
                        sample("bank.csv"),
                        "text/csv")
                .multiPart("fileType", "BANK")
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId);

        assertEquals(201, response.statusCode());
        assertFalse(response.asString().contains("storageKey"));
        UUID fileId = UUID.fromString(response.jsonPath().getString("id"));
        UploadedFile file = fileService.getFileById(fileId).orElseThrow();
        assertTrue(file.getStorageKey().matches(
                "[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.csv"));

        Path storedFile = storageService.getStoredFilePath(file.getStorageKey());
        assertTrue(Files.isRegularFile(storedFile));
        assertEquals(file.getStorageKey(), storedFile.getFileName().toString());
    }

    @Test
    void invalidCsvIsPersistedWithoutImportingAnyRows() throws IOException {
        UUID jobId = createJob("invalid-" + UUID.randomUUID());
        byte[] smallCsv = "not a real CSV\n"
                .getBytes(java.nio.charset.StandardCharsets.UTF_8);

        given()
                .multiPart("file", "not-csv.txt", smallCsv, "text/plain")
                .multiPart("fileType", "BANK")
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId)
                .then()
                .statusCode(400);

        given()
                .multiPart("file", "invalid-type.csv", smallCsv, "text/csv")
                .multiPart("fileType", "OTHER")
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId)
                .then()
                .statusCode(400);

        given()
                .multiPart("file", "empty.csv", new byte[0], "text/csv")
                .multiPart("fileType", "BANK")
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId)
                .then()
                .statusCode(400);

        given()
                .contentType("application/json")
                .body(Map.of("fileType", "BANK"))
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId)
                .then()
                .statusCode(415);

        given()
                .multiPart(
                        "file",
                        "oversized.csv",
                        new byte[26_214_401],
                        "text/csv")
                .multiPart("fileType", "BANK")
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId)
                .then()
                .statusCode(413);

        byte[] invalidCsv = (
                "transactionReference,accountNumber,amount,currency,transactionDate\n"
                        + "BROKEN,ACC-1,not-a-number,usd,2026-10-01\n")
                .getBytes(java.nio.charset.StandardCharsets.UTF_8);
        UUID fileId = uploadCsv(jobId, "invalid.csv", invalidCsv, "BANK");

        Response validation = given()
                .when()
                .post("/api/files/{fileId}/validate", fileId);
        assertEquals(200, validation.statusCode());
        assertEquals("INVALID", validation.jsonPath().getString("status"));
        assertTrue(validation.jsonPath().getList("errors").size() >= 2);

        given()
                .when()
                .get("/api/files/{fileId}/status", fileId)
                .then()
                .statusCode(200)
                .body("status", is("INVALID"))
                .body("importedRecordCount", is(0))
                .body("errors.size()", is(validation.jsonPath().getList("errors").size()));

        given()
                .when()
                .get("/api/transactions/files/{fileId}", fileId)
                .then()
                .statusCode(200)
                .body("size()", is(0));

        given()
                .when()
                .post("/api/reconciliation/{jobId}/start", jobId)
                .then()
                .statusCode(409);
    }

    @Test
    void metadataRegistrationAndManualTransactionRoutesRemainAvailable() {
        UUID jobId = createJob("metadata-" + UUID.randomUUID());

        String fileIdValue = given()
                .contentType("application/json")
                .body(Map.of(
                        "originalFileName", "manual.csv",
                        "fileType", "BANK",
                        "fileSize", 123))
                .when()
                .post("/api/jobs/{jobId}/files", jobId)
                .then()
                .statusCode(201)
                .extract()
                .path("id");
        UUID fileId = UUID.fromString(fileIdValue);

        String transactionIdValue = given()
                .contentType("application/json")
                .body(Map.of(
                        "transactionReference", "MANUAL-1",
                        "accountNumber", "ACC-M",
                        "amount", -5.25,
                        "currency", "USD",
                        "transactionDate", "2026-10-01",
                        "description", "Manual transaction",
                        "transactionType", "BANK"))
                .when()
                .post("/api/transactions/files/{fileId}", fileId)
                .then()
                .statusCode(201)
                .extract()
                .path("id");
        UUID transactionId = UUID.fromString(transactionIdValue);

        given()
                .when()
                .get("/api/transactions/{transactionId}", transactionId)
                .then()
                .statusCode(200)
                .body("transactionReference", is("MANUAL-1"));

        given()
                .when()
                .get("/api/transactions/files/{fileId}?type=BANK", fileId)
                .then()
                .statusCode(200)
                .body("size()", is(1));
    }

    @Test
    void transactionRollbackRemovesTheNewlyStoredFile() throws IOException {
        UUID jobId = createJob("rollback-" + UUID.randomUUID());
        Path temporaryCsv = Files.createTempFile("fintrack-rollback-", ".csv");
        Files.writeString(
                temporaryCsv,
                "transactionReference,accountNumber,amount,currency,transactionDate\n"
                        + "R-1,ACC-1,10.00,USD,2026-10-01\n");
        long fileSize = Files.size(temporaryCsv);
        java.util.concurrent.atomic.AtomicReference<String> storageKey =
                new java.util.concurrent.atomic.AtomicReference<>();

        try {
            assertThrows(RuntimeException.class, () ->
                    QuarkusTransaction.requiringNew().run(() -> {
                        var file = fileService.uploadFile(
                                jobId,
                                temporaryCsv,
                                "rollback.csv",
                                "BANK",
                                fileSize);
                        storageKey.set(file.getStorageKey());
                        throw new IllegalStateException("force test rollback");
                    }));

            assertNotNull(storageKey.get());
            String storedKey = storageKey.get();
            assertThrows(
                    IOException.class,
                    () -> storageService.getStoredFilePath(storedKey));
        } finally {
            Files.deleteIfExists(temporaryCsv);
        }
    }

    @Test
    void reconciliationExecutionFailureDoesNotLeaveJobProcessing() throws IOException, SQLException {
        UUID jobId = createJob("failed-" + UUID.randomUUID());
        UUID bankFileId = uploadCsv(jobId, "bank.csv", sample("bank.csv"), "BANK");
        UUID internalFileId =
                uploadCsv(jobId, "internal.csv", sample("internal.csv"), "INTERNAL");
        given().post("/api/files/{fileId}/validate", bankFileId).then().statusCode(200);
        given().post("/api/files/{fileId}/validate", internalFileId).then().statusCode(200);
        addExistingResult(jobId);

        given()
                .when()
                .post("/api/reconciliation/{jobId}/start", jobId)
                .then()
                .statusCode(409);

        given()
                .when()
                .get("/api/jobs/{jobId}", jobId)
                .then()
                .statusCode(200)
                .body("status", is("FAILED"))
                .body("errorMessage", is("Reconciliation processing failed"));
    }

    private UUID createJob(String name) {
        String jobIdValue = given()
                .contentType("application/json")
                .body(Map.of("jobName", name))
                .when()
                .post("/api/jobs")
                .then()
                .statusCode(201)
                .extract()
                .path("id");
        UUID jobId = UUID.fromString(jobIdValue);
        createdJobs.add(jobId);
        return jobId;
    }

    private UUID uploadCsv(
            UUID jobId,
            String fileName,
            byte[] content,
            String fileType) {
        String fileId = given()
                .multiPart("file", fileName, content, "text/csv")
                .multiPart("fileType", fileType)
                .when()
                .post("/api/jobs/{jobId}/files/upload", jobId)
                .then()
                .statusCode(201)
                .extract()
                .path("id");
        return UUID.fromString(fileId);
    }

    private byte[] sample(String name) throws IOException {
        try (InputStream input = getClass().getResourceAsStream("/samples/" + name)) {
            assertNotNull(input, "Missing test sample: " + name);
            return input.readAllBytes();
        }
    }

    private void addExistingResult(UUID jobId) throws SQLException {
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(
                        "insert into reconciliation_results "
                                + "(id, reconciliation_job_id, status, created_at) "
                                + "values (?, ?, 'MATCHED', current_timestamp)")) {
            statement.setObject(1, UUID.randomUUID());
            statement.setObject(2, jobId);
            statement.executeUpdate();
        }
    }

    @AfterEach
    void removeCreatedRowsAndStoredFiles() throws SQLException, IOException {
        try (Connection connection = dataSource.getConnection()) {
            for (UUID jobId : createdJobs) {
                try (PreparedStatement query = connection.prepareStatement(
                        "select storage_key from uploaded_files "
                                + "where reconciliation_job_id = ?")) {
                    query.setObject(1, jobId);
                    try (ResultSet rows = query.executeQuery()) {
                        while (rows.next()) {
                            String storageKey = rows.getString(1);
                            if (storageKey != null) {
                                storageService.delete(storageKey);
                            }
                        }
                    }
                }

                executeDelete(
                        connection,
                        "delete from reconciliation_results where reconciliation_job_id = ?",
                        jobId);
                executeDelete(
                        connection,
                        "delete from transactions where uploaded_file_id in "
                                + "(select id from uploaded_files where reconciliation_job_id = ?)",
                        jobId);
                executeDelete(
                        connection,
                        "delete from uploaded_files where reconciliation_job_id = ?",
                        jobId);
                executeDelete(
                        connection,
                        "delete from reconciliation_jobs where id = ?",
                        jobId);
            }
        } finally {
            createdJobs.clear();
        }
    }

    private void executeDelete(
            Connection connection,
            String sql,
            UUID jobId) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setObject(1, jobId);
            statement.executeUpdate();
        }
    }
}
