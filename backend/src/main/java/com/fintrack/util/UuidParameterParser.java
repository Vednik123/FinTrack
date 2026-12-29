package com.fintrack.util;

import com.fintrack.exception.BadRequestException;

import java.util.UUID;

/**
 * Converts path UUID strings into identifiers with a consistent HTTP 400 error.
 */
public final class UuidParameterParser {

    private UuidParameterParser() {
    }

    /**
     * Parses a UUID path parameter and reports malformed values as bad requests.
     *
     * @param value raw path segment
     * @param parameterName path parameter label
     * @return parsed UUID
     */
    public static UUID parse(String value, String parameterName) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException(
                    parameterName + " must be a valid UUID");
        }
    }
}
