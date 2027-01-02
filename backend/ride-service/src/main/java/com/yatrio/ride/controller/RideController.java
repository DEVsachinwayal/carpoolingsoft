package com.yatrio.ride.controller;

import com.yatrio.common.exception.ApiException;
import com.yatrio.common.security.AuthUser;
import com.yatrio.ride.dto.RideDtos.*;
import com.yatrio.ride.entity.Region;
import com.yatrio.ride.service.RideService;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class RideController {

    private final RideService rideService;
    private final String internalServiceKey;

    public RideController(
        RideService rideService,
        @org.springframework.beans.factory.annotation.Value("${yatrio.internal-key:}") String internalServiceKey
    ) {
        this.rideService = rideService;
        this.internalServiceKey = internalServiceKey == null ? "" : internalServiceKey.trim();
    }

    // ---- Vehicles ----
    @GetMapping("/api/vehicles/me")
    public List<VehicleResponse> myVehicles() {
        return rideService.getMyVehicles(requireUser());
    }

    @GetMapping("/api/vehicles/driver/{driverId}")
    public List<VehicleResponse> driverVehicles(@PathVariable UUID driverId) {
        return rideService.getApprovedVehiclesForDriver(driverId);
    }

    @PostMapping("/api/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public VehicleResponse addVehicle(@Valid @RequestBody VehicleRequest req) {
        return rideService.addVehicle(requireUser(), req);
    }

    @PutMapping("/api/vehicles/{id}")
    public VehicleResponse updateVehicle(@PathVariable UUID id, @Valid @RequestBody VehicleRequest req) {
        return rideService.updateVehicle(requireUser(), id, req);
    }

    @DeleteMapping("/api/vehicles/{id}")
    public Map<String, Boolean> removeVehicle(@PathVariable UUID id) {
        rideService.removeVehicle(requireUser(), id);
        return Map.of("ok", true);
    }

    @GetMapping("/api/admin/vehicles")
    @PreAuthorize("hasRole('ADMIN')")
    public List<VehicleResponse> allVehicles() {
        return rideService.getAllVehicles();
    }

    @PatchMapping("/api/admin/vehicles/{id}/approval")
    @PreAuthorize("hasRole('ADMIN')")
    public VehicleResponse approveVehicle(@PathVariable UUID id, @RequestBody ApprovalRequest req) {
        String status = req.status() != null && !req.status().isBlank()
            ? req.status()
            : (req.approved() ? "verified" : "pending_verification");
        return rideService.updateVehicleVerification(id, status, req.reason());
    }

    @PatchMapping("/api/admin/vehicles/{id}/verification")
    @PreAuthorize("hasRole('ADMIN')")
    public VehicleResponse updateVehicleVerification(@PathVariable UUID id, @RequestBody ApprovalRequest req) {
        String status = req.status() != null && !req.status().isBlank()
            ? req.status()
            : (req.approved() ? "verified" : "pending_verification");
        return rideService.updateVehicleVerification(id, status, req.reason());
    }

    // ---- Rides ----
    @GetMapping("/api/rides")
    public List<RideResponse> searchRides(
        @RequestParam(required = false) String from,
        @RequestParam(required = false) String to,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
        @RequestParam(required = false) String kind,
        @RequestParam(required = false) String countryCode,
        @RequestParam(required = false) BigDecimal maxPrice,
        @RequestParam(required = false) Integer minSeats,
        @RequestParam(required = false) String sort
    ) {
        return rideService.searchRides(from, to, date, kind, countryCode, maxPrice, minSeats, sort);
    }

    @GetMapping("/api/rides/{id}")
    public RideResponse getRide(@PathVariable UUID id) {
        return rideService.getRide(id);
    }

    @GetMapping("/api/rides/mine")
    public List<RideResponse> myRides() {
        return rideService.getMyRides(requireUser());
    }

    @PostMapping("/api/rides")
    @ResponseStatus(HttpStatus.CREATED)
    public RideResponse publishRide(@Valid @RequestBody RideRequest req) {
        return rideService.publishRide(requireUser(), req);
    }

    @PutMapping("/api/rides/{id}")
    public RideResponse updateRide(@PathVariable UUID id, @RequestBody RideUpdateRequest req) {
        return rideService.updateRide(requireUser(), id, req);
    }

    @PostMapping("/api/rides/{id}/cancel")
    public RideResponse cancelRide(@PathVariable UUID id) {
        return rideService.changeRideStatus(id, requireUser(), AuthUser.isAdmin(), "CANCELLED");
    }

    @PostMapping("/api/rides/{id}/complete")
    public RideResponse completeRide(@PathVariable UUID id) {
        return rideService.changeRideStatus(id, requireUser(), AuthUser.isAdmin(), "COMPLETED");
    }

    @PostMapping("/api/rides/{id}/reserve")
    public RideResponse reserveSeats(
        @PathVariable UUID id,
        @RequestHeader(value = "X-Internal-Service-Key", required = false) String key,
        @Valid @RequestBody SeatChangeRequest req
    ) {
        verifyInternalKey(key);
        return rideService.reserveSeats(id, req.seats());
    }

    @PostMapping("/api/rides/{id}/release")
    public RideResponse releaseSeats(
        @PathVariable UUID id,
        @RequestHeader(value = "X-Internal-Service-Key", required = false) String key,
        @Valid @RequestBody SeatChangeRequest req
    ) {
        verifyInternalKey(key);
        return rideService.releaseSeats(id, req.seats());
    }

    private void verifyInternalKey(String providedKey) {
        if (!internalServiceKey.isBlank() && !internalServiceKey.equals(providedKey)) {
            throw ApiException.forbidden("Invalid internal service key.");
        }
    }

    @GetMapping("/api/admin/rides")
    @PreAuthorize("hasRole('ADMIN')")
    public List<RideResponse> allRides() {
        return rideService.getAllRides();
    }

    @PatchMapping("/api/admin/rides/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public RideResponse setRideStatus(@PathVariable UUID id, @Valid @RequestBody StatusRequest req) {
        return rideService.changeRideStatus(id, requireUser(), true, req.status());
    }

    // ---- Regions ----
    @GetMapping("/api/regions")
    public List<Region> regions() {
        return rideService.getRegions();
    }

    @PatchMapping("/api/admin/regions/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Region setRegion(@PathVariable UUID id, @RequestBody RegionActiveRequest req) {
        return rideService.setRegionActive(id, req.active());
    }

    private UUID requireUser() {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return userId;
    }
}
