package com.yatrio.ride.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public final class RideDtos {

    private RideDtos() {}

    public record VehicleRequest(
        @NotBlank String name,
        @NotBlank String number,
        @NotBlank String type, // car, bike
        @Min(1) @Max(7) int seats,
        String color,
        String photo,
        String rcNumber,
        LocalDate rcExpiryDate,
        String insuranceNumber,
        LocalDate insuranceExpiryDate
    ) {}

    public record VehicleResponse(
        UUID id, UUID ownerId, String type, String name, String number,
        int seats, String color, String photo, boolean approved,
        String verificationStatus, String verificationReason,
        String rcNumber, LocalDate rcExpiryDate,
        String insuranceNumber, LocalDate insuranceExpiryDate,
        boolean eligibleToPublish, String eligibilityMessage
    ) {}

    public record ApprovalRequest(boolean approved, String status, String reason) {}

    public record RideRequest(
        @NotNull UUID vehicleId,
        @NotBlank String from,
        @NotBlank String to,
        String fromPoint,
        String toPoint,
        String countryCode,
        Double fromLat,
        Double fromLon,
        Double toLat,
        Double toLon,
        @NotNull LocalDate date,
        @NotNull LocalTime time,
        @Min(1) @Max(7) Integer seatsTotal,
        @NotNull @DecimalMin("1.0") BigDecimal pricePerSeat,
        Integer distanceKm,
        Integer durationMins,
        List<String> amenities,
        List<String> stops,
        String note
    ) {}

    public record RideUpdateRequest(
        String from, String to, String fromPoint, String toPoint,
        LocalDate date, LocalTime time, Integer seatsTotal,
        BigDecimal pricePerSeat, Integer distanceKm, Integer durationMins,
        List<String> amenities, List<String> stops, String note
    ) {}

    public record RideResponse(
        UUID id, UUID driverId, UUID vehicleId, String kind,
        String from, String to, String fromPoint, String toPoint,
        String countryCode, Double fromLat, Double fromLon, Double toLat, Double toLon,
        LocalDate date, LocalTime time, int seatsTotal, int seatsBooked,
        BigDecimal pricePerSeat, int distanceKm, int durationMins,
        List<String> amenities, List<String> stops, String note, String status
    ) {}

    public record SeatChangeRequest(@Min(1) @Max(7) int seats) {}
    public record StatusRequest(@NotBlank String status) {}
    public record RegionActiveRequest(boolean active) {}
}
