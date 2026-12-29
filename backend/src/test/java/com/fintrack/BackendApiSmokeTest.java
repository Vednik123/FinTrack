package com.fintrack;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.common.QuarkusTestResource;
import io.restassured.response.Response;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Smoke-tests health and OpenAPI endpoints used during backend integration.
 */
@QuarkusTest
@QuarkusTestResource(JwtTestResource.class)
class BackendApiSmokeTest {

    @Test
    void healthEndpointReportsDatabaseReadiness() {
        given()
                .when().get("/q/health/ready")
                .then()
                .statusCode(200);
    }

    @Test
    void openApiContainsCoreFinTrackRoutes() {
        Response response = given()
                .accept("application/json")
                .when()
                .get("/q/openapi");

        assertEquals(200, response.statusCode());
        String specification = response.asString();
        assertTrue(response.jsonPath().getString("openapi") != null);
        assertTrue(specification.contains("/api/jobs"));
        assertTrue(specification.contains("/api/jobs/{jobId}/files/upload"));
        assertTrue(specification.contains("multipart/form-data"));
        assertTrue(specification.contains("\"file\""));
        assertTrue(specification.contains("\"fileType\""));
        assertFalse(specification.contains("storageKey"));
    }

}