package com.yatrio.booking.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class BookingDtos {

    private BookingDtos() {}

    public record CreateBookingRequest(
        @NotNull UUID rideId,
        @Min(1) @Max(7) int seats,
        String note
    ) {}

    public record BookingResponse(
        UUID id, UUID rideId, UUID passengerId, UUID driverId,
        int seats, BigDecimal total, String status, String note, Instant createdAt
    ) {}

    public record PaymentVerifyRequest(
        @NotNull UUID bookingId,
        @NotBlank String razorpayOrderId,
        @NotBlank String razorpayPaymentId,
        @NotBlank String razorpaySignature
    ) {}

    public record PaymentResponse(
        UUID id, UUID bookingId, BigDecimal amount, String currency,
        String providerOrderId, String providerPaymentId, String status
    ) {}

    public record ReviewRequest(
        @NotNull UUID rideId,
        @NotNull UUID driverId,
        @NotBlank String authorName,
        @Min(1) @Max(5) int rating,
        @Min(1) @Max(5) Integer vehicleRating,
        String comment
    ) {}

    public record ComplaintRequest(
        UUID rideId,
        @NotBlank String against,
        @NotBlank String subject,
        @NotBlank String message
    ) {}

    public record ComplaintStatusRequest(@NotBlank String status) {}
}
