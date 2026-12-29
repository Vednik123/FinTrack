package com.fintrack.util;

import com.fintrack.exception.BadRequestException;

import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * Parses enum query parameters and returns consistent client-facing 400 errors.
 */
public final class EnumParameterParser {

    private EnumParameterParser() {
    }

    /**
     * Parses an optional enum query parameter without leaking conversion details.
     *
     * @param value query parameter value
     * @param enumType allowed enum type
     * @param parameterName query parameter label
     * @param <E> enum type
     * @return parsed value, or null when the query parameter was omitted
     */
    public static <E extends Enum<E>> E parse(
            String value,
            Class<E> enumType,
            String parameterName) {
        if (value == null) {
            return null;
        }
        String allowedValues = Arrays.stream(enumType.getEnumConstants())
                .map(Enum::name)
                .collect(Collectors.joining(", "));
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException(
                    parameterName + " must be one of: " + allowedValues);
        }
    }
}
