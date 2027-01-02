package com.yatrio.common.dto;

import java.time.Instant;
import java.util.Map;

/**
 * Standard error response returned by every YATRIO microservice.
 */
public record ErrorResponse(
    int status,
    String error,
    String message,
    Map<String, String> fields,
    Instant timestamp
) {
    public static ErrorResponse of(int status, String error, String message) {
        return new ErrorResponse(status, error, message, Map.of(), Instant.now());
    }

    public static ErrorResponse validation(String message, Map<String, String> fields) {
        return new ErrorResponse(400, "VALIDATION_ERROR", message, fields, Instant.now());
    }
}
