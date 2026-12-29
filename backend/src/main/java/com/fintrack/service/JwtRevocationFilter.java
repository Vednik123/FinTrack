package com.fintrack.service;

import com.fintrack.dto.ErrorResponse;
import com.fintrack.repository.RevokedTokenRepository;
import jakarta.annotation.Priority;
import jakarta.inject.Inject;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;
import io.quarkus.security.identity.SecurityIdentity;
import org.eclipse.microprofile.jwt.JsonWebToken;

/**
 * Rejects authenticated requests whose bearer token was logged out.
 */
@Provider
@Priority(Priorities.AUTHORIZATION)
public class JwtRevocationFilter implements ContainerRequestFilter {

    private final SecurityIdentity identity;
    private final RevokedTokenRepository revokedTokenRepository;

    @Inject
    public JwtRevocationFilter(
            SecurityIdentity identity,
            RevokedTokenRepository revokedTokenRepository) {
        this.identity = identity;
        this.revokedTokenRepository = revokedTokenRepository;
    }

    @Override
    public void filter(ContainerRequestContext requestContext) {
        if (identity.isAnonymous()
                || !(identity.getPrincipal() instanceof JsonWebToken token)) {
            return;
        }
        String tokenId = token.getTokenID();
        if (tokenId != null && revokedTokenRepository.isRevoked(tokenId)) {
            requestContext.abortWith(Response.status(Response.Status.UNAUTHORIZED)
                    .type(MediaType.APPLICATION_JSON)
                    .entity(new ErrorResponse(
                            401,
                            "Unauthorized",
                            "Authentication is required.",
                            requestContext.getUriInfo().getPath()))
                    .build());
        }
    }
}
