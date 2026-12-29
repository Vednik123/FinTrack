package com.fintrack;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.common.QuarkusTestResource;
import io.restassured.response.Response;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

/**
 * Verifies JWT authentication, logout revocation, and account-level data scope.
 */
@QuarkusTest
@QuarkusTestResource(JwtTestResource.class)
class AuthIntegrationTest {

    @Inject
    DataSource dataSource;

    private final List<UUID> userIds = new ArrayList<>();
    private final List<UUID> jobIds = new ArrayList<>();

    @Test
    void registrationLoginAndLogoutUseServerManagedIdentity() throws SQLException {
        Account first = register("auth-" + UUID.randomUUID() + "@example.test");
        Account second = register("auth-" + UUID.randomUUID() + "@example.test");

        assertNotEquals(first.userId(), second.userId());
        given()
                .auth().oauth2(first.token())
                .when()
                .get("/api/auth/me")
                .then()
                .statusCode(200)
                .body("email", is(first.email()))
                .body("role", is("FINANCE_ANALYST"));

        String jobIdValue = given()
                .auth().oauth2(first.token())
                .contentType("application/json")
                .body(Map.of("jobName", "Private job"))
                .when()
                .post("/api/jobs")
                .then()
                .statusCode(201)
                .extract()
                .path("id");
        UUID jobId = UUID.fromString(jobIdValue);
        jobIds.add(jobId);

        given()
                .auth().oauth2(second.token())
                .when()
                .get("/api/jobs")
                .then()
                .statusCode(200)
                .body("size()", is(0));
        given()
                .auth().oauth2(second.token())
                .when()
                .get("/api/jobs/{jobId}", jobId)
                .then()
                .statusCode(404);

        given()
                .auth().oauth2(first.token())
                .when()
                .post("/api/auth/logout")
                .then()
                .statusCode(204);
        given()
                .auth().oauth2(first.token())
                .when()
                .get("/api/jobs")
                .then()
                .statusCode(401);

        Response login = given()
                .contentType("application/json")
                .body(Map.of("email", first.email(), "password", "FinTrackTest2026"))
                .when()
                .post("/api/auth/login");
        assertEquals(200, login.statusCode());
        given()
                .auth().oauth2(login.jsonPath().getString("accessToken"))
                .when()
                .get("/api/jobs/{jobId}", jobId)
                .then()
                .statusCode(200);

        given()
                .contentType("application/json")
                .body(Map.of(
                        "name", "Another name",
                        "email", first.email(),
                        "password", "FinTrackTest2026"))
                .when()
                .post("/api/auth/register")
                .then()
                .statusCode(409);
    }

    @Test
    void protectedRoutesRejectRequestsWithoutBearerAuthentication() {
        given()
                .when()
                .get("/api/jobs")
                .then()
                .statusCode(401);
    }

    private Account register(String email) {
        Response response = given()
                .contentType("application/json")
                .body(Map.of(
                        "name", "FinTrack Test",
                        "email", email,
                        "password", "FinTrackTest2026"))
                .when()
                .post("/api/auth/register");
        assertEquals(201, response.statusCode());
        UUID userId = UUID.fromString(response.jsonPath().getString("user.id"));
        userIds.add(userId);
        return new Account(
                userId,
                email,
                response.jsonPath().getString("accessToken"));
    }

    @AfterEach
    void cleanTestAccounts() throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            for (UUID jobId : jobIds) {
                executeDelete(connection,
                        "delete from reconciliation_results where reconciliation_job_id = ?",
                        jobId);
                executeDelete(connection,
                        "delete from transactions where uploaded_file_id in "
                                + "(select id from uploaded_files where reconciliation_job_id = ?)",
                        jobId);
                executeDelete(connection,
                        "delete from uploaded_files where reconciliation_job_id = ?",
                        jobId);
                executeDelete(connection,
                        "delete from reconciliation_jobs where id = ?",
                        jobId);
            }
            for (UUID userId : userIds) {
                executeDelete(connection,
                        "delete from user_preferences where user_id = ?",
                        userId);
                executeDelete(connection, "delete from app_users where id = ?", userId);
            }
        } finally {
            jobIds.clear();
            userIds.clear();
        }
    }

    private void executeDelete(
            Connection connection, String sql, UUID id) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setObject(1, id);
            statement.executeUpdate();
        }
    }

    private record Account(UUID userId, String email, String token) {
    }
}
