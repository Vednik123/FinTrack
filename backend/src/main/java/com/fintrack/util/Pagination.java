package com.fintrack.util;

import com.fintrack.exception.BadRequestException;

import io.quarkus.hibernate.orm.panache.PanacheQuery;
import jakarta.ws.rs.core.Response;

/**
 * Validates optional offset pagination and applies it without changing default list responses.
 *
 * @param offset zero-based row offset
 * @param limit maximum rows returned
 * @param requested whether the caller supplied pagination parameters
 */
public record Pagination(int offset, int limit, boolean requested) {

    private static final int DEFAULT_LIMIT = 100;
    private static final int MAX_LIMIT = 500;

    /**
     * Builds a page from optional query parameters.
     */
    public static Pagination from(Integer limit, Integer offset) {
        if (limit == null && offset == null) {
            return new Pagination(0, 0, false);
        }
        int pageLimit = limit == null ? DEFAULT_LIMIT : limit;
        int pageOffset = offset == null ? 0 : offset;
        if (pageLimit < 1 || pageLimit > MAX_LIMIT) {
            throw new BadRequestException(
                    "limit must be between 1 and " + MAX_LIMIT);
        }
        if (pageOffset < 0 || pageOffset > Integer.MAX_VALUE - pageLimit) {
            throw new BadRequestException(
                    "offset must be a non-negative supported integer");
        }
        return new Pagination(pageOffset, pageLimit, true);
    }

    /**
     * Applies the validated offset range to a Panache query.
     */
    public <T> PanacheQuery<T> apply(PanacheQuery<T> query) {
        if (!requested) {
            return query;
        }
        return query.range(offset, offset + limit - 1);
    }

    /**
     * Adds pagination metadata while leaving the JSON array contract unchanged.
     */
    public Response.ResponseBuilder addHeaders(
            Response.ResponseBuilder response,
            long totalCount) {
        if (!requested) {
            return response;
        }
        return response
                .header("X-Total-Count", totalCount)
                .header("X-Page-Limit", limit)
                .header("X-Page-Offset", offset);
    }
}
