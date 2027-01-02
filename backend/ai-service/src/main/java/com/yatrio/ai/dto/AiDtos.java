package com.yatrio.ai.dto;

import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public final class AiDtos {

    private AiDtos() {}

    public record AiSearchRequest(
        @NotBlank String query,
        String countryCode
    ) {}

    public record ParsedQuery(
        String from,
        String to,
        LocalDate date,
        String kind,
        BigDecimal maxPrice
    ) {}

    public record RideSummary(
        UUID id,
        UUID driverId,
        UUID vehicleId,
        String kind,
        String from,
        String to,
        String fromPoint,
        String toPoint,
        String countryCode,
        LocalDate date,
        LocalTime time,
        int seatsTotal,
        int seatsBooked,
        BigDecimal pricePerSeat,
        int distanceKm,
        int durationMins,
        String note,
        String status
    ) {}

    public record AiStatusResponse(
        boolean aiConfigured,
        String mode,
        String message
    ) {}

    public record AiSearchResponse(
        boolean ok,
        boolean aiConfigured,
        String mode,
        String from,
        String to,
        LocalDate date,
        String kind,
        BigDecimal maxPrice,
        String message,
        List<RideSummary> rides
    ) {}
}
