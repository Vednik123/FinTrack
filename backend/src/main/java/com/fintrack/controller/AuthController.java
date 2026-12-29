package com.fintrack.controller;

import com.fintrack.dto.AuthResponse;
import com.fintrack.dto.AuthUserResponse;
import com.fintrack.dto.LoginRequest;
import com.fintrack.dto.RegisterRequest;
import com.fintrack.dto.UpdateProfileRequest;
import com.fintrack.service.AuthService;
import com.fintrack.service.CurrentUser;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;
import io.quarkus.security.Authenticated;

/**
 * Exposes account registration, login, logout, and current-profile operations.
 */
@Path("/api/auth")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthController {

    private final AuthService authService;
    private final CurrentUser currentUser;
    private final JsonWebToken token;

    @Inject
    public AuthController(
            AuthService authService,
            CurrentUser currentUser,
            JsonWebToken token) {
        this.authService = authService;
        this.currentUser = currentUser;
        this.token = token;
    }

    @POST
    @Path("/register")
    @PermitAll
    public Response register(@Valid RegisterRequest request) {
        AuthResponse response = authService.register(
                request.name(),
                request.email(),
                request.password());
        return Response.status(Response.Status.CREATED).entity(response).build();
    }

    @POST
    @Path("/login")
    @PermitAll
    public AuthResponse login(@Valid LoginRequest request) {
        return authService.login(request.email(), request.password());
    }

    @POST
    @Path("/logout")
    @Consumes(MediaType.WILDCARD)
    public Response logout() {
        authService.logout(token);
        return Response.noContent().build();
    }

    @GET
    @Path("/me")
    public AuthUserResponse currentProfile() {
        return authService.getProfile(currentUser.id());
    }

    @PATCH
    @Path("/me")
    public AuthUserResponse updateProfile(@Valid UpdateProfileRequest request) {
        return authService.updateProfile(
                currentUser.id(),
                request.name(),
                request.email());
    }
}
