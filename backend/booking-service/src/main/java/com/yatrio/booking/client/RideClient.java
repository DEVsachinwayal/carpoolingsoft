package com.yatrio.booking.client;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "RIDE-SERVICE")
public interface RideClient {

    @GetMapping("/api/rides/{id}")
    RideSummary getRide(@PathVariable UUID id);

    @PostMapping("/api/rides/{id}/reserve")
    RideSummary reserveSeats(@PathVariable UUID id, @RequestBody SeatPayload payload);

    @PostMapping("/api/rides/{id}/release")
    RideSummary releaseSeats(@PathVariable UUID id, @RequestBody SeatPayload payload);

    record SeatPayload(int seats) {}

    record RideSummary(
        UUID id,
        UUID driverId,
        UUID vehicleId,
        String kind,
        String from,
        String to,
        LocalDate date,
        LocalTime time,
        int seatsTotal,
        int seatsBooked,
        BigDecimal pricePerSeat,
        String status
    ) {}
}
