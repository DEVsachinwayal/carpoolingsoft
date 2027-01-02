package com.yatrio.ride.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.yatrio.common.exception.ApiException;
import com.yatrio.ride.dto.RideDtos.*;
import com.yatrio.ride.entity.Region;
import com.yatrio.ride.entity.Ride;
import com.yatrio.ride.entity.Vehicle;
import com.yatrio.ride.repository.RegionRepository;
import com.yatrio.ride.repository.RideRepository;
import com.yatrio.ride.repository.VehicleRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RideServiceTest {

    @Mock private RideRepository rideRepository;
    @Mock private VehicleRepository vehicleRepository;
    @Mock private RegionRepository regionRepository;

    private RideService rideService;

    @BeforeEach
    void setUp() {
        rideService = new RideService(rideRepository, vehicleRepository, regionRepository);
    }

    @Test
    void addBikeWithMoreThanOneSeatIsRejected() {
        UUID ownerId = UUID.randomUUID();
        VehicleRequest req = new VehicleRequest(
            "Royal Enfield", "MH12AB1234", "bike", 2, "Black", "",
            null, null, null, null
        );

        ApiException ex = assertThrows(ApiException.class, () -> rideService.addVehicle(ownerId, req));
        assertEquals("BAD_REQUEST", ex.getCode());
        verify(vehicleRepository, never()).save(any());
    }

    @Test
    void addVehicleWithoutDocsStartsNotSubmittedAndNeverAutoVerifies() {
        UUID ownerId = UUID.randomUUID();
        VehicleRequest req = new VehicleRequest(
            "Maruti Swift Dzire", "MH12CD5678", "car", 4, "White", "",
            "", null, "", null
        );
        when(vehicleRepository.existsByNumberIgnoreCase("MH12CD5678")).thenReturn(false);
        when(vehicleRepository.save(any(Vehicle.class))).thenAnswer(inv -> {
            Vehicle v = inv.getArgument(0);
            v.setId(UUID.randomUUID());
            return v;
        });

        VehicleResponse res = rideService.addVehicle(ownerId, req);
        assertFalse(res.approved());
        assertEquals("not_submitted", res.verificationStatus());
        assertTrue(res.eligibleToPublish());
    }

    @Test
    void addVehicleWithDocsStartsPendingVerificationAndRemainsEligible() {
        UUID ownerId = UUID.randomUUID();
        VehicleRequest req = new VehicleRequest(
            "Maruti Swift Dzire", "MH12EF9012", "car", 4, "Silver", "",
            "MH12EF9012", LocalDate.now().plusYears(2), "INS/2026/100", LocalDate.now().plusYears(1)
        );
        when(vehicleRepository.existsByNumberIgnoreCase("MH12EF9012")).thenReturn(false);
        when(vehicleRepository.save(any(Vehicle.class))).thenAnswer(inv -> {
            Vehicle v = inv.getArgument(0);
            v.setId(UUID.randomUUID());
            return v;
        });

        VehicleResponse res = rideService.addVehicle(ownerId, req);
        assertFalse(res.approved());
        assertEquals("pending_verification", res.verificationStatus());
        assertTrue(res.eligibleToPublish());
    }

    @Test
    void publishRideAllowsPendingVerificationVehicleWithoutManualApproval() {
        UUID driverId = UUID.randomUUID();
        UUID vehicleId = UUID.randomUUID();
        Vehicle v = new Vehicle();
        v.setId(vehicleId);
        v.setOwnerId(driverId);
        v.setType("car");
        v.setSeats(4);
        v.setApproved(false);
        v.setVerificationStatus("pending_verification");
        when(vehicleRepository.findById(vehicleId)).thenReturn(Optional.of(v));
        when(regionRepository.findByCityIgnoreCaseAndCountryCodeIgnoreCase("Pune", "IN"))
            .thenReturn(Optional.empty());
        when(rideRepository.save(any(Ride.class))).thenAnswer(inv -> {
            Ride r = inv.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });

        RideRequest req = new RideRequest(
            vehicleId, "Pune", "Mumbai", "Swargate", "Dadar", "IN",
            18.52, 73.85, 19.07, 72.87,
            LocalDate.now().plusDays(1), LocalTime.of(8, 30), 3,
            new BigDecimal("400"), 150, 180, List.of("AC"), List.of(), "No smoking"
        );

        RideResponse res = rideService.publishRide(driverId, req);
        assertEquals("active", res.status());
        assertEquals(3, res.seatsTotal());
    }

    @Test
    void publishRideBlocksExpiredInsurance() {
        UUID driverId = UUID.randomUUID();
        UUID vehicleId = UUID.randomUUID();
        Vehicle v = new Vehicle();
        v.setId(vehicleId);
        v.setOwnerId(driverId);
        v.setType("car");
        v.setSeats(4);
        v.setApproved(false);
        v.setVerificationStatus("expired");
        v.setInsuranceExpiryDate(LocalDate.now().minusDays(2));
        when(vehicleRepository.findById(vehicleId)).thenReturn(Optional.of(v));

        RideRequest req = new RideRequest(
            vehicleId, "Pune", "Mumbai", "Swargate", "Dadar", "IN",
            18.52, 73.85, 19.07, 72.87,
            LocalDate.now().plusDays(1), LocalTime.of(8, 30), 2,
            new BigDecimal("400"), 150, 180, List.of("AC"), List.of(), ""
        );

        ApiException ex = assertThrows(ApiException.class, () -> rideService.publishRide(driverId, req));
        assertEquals("BAD_REQUEST", ex.getCode());
        assertTrue(ex.getMessage().toLowerCase().contains("insurance expired"));
    }

    @Test
    void publishRideBlocksPausedRegion() {
        UUID driverId = UUID.randomUUID();
        UUID vehicleId = UUID.randomUUID();
        Vehicle v = new Vehicle();
        v.setId(vehicleId);
        v.setOwnerId(driverId);
        v.setType("car");
        v.setSeats(4);
        v.setApproved(true);
        v.setVerificationStatus("verified");

        Region paused = new Region();
        paused.setCity("Pune");
        paused.setCountryCode("IN");
        paused.setActive(false);

        when(vehicleRepository.findById(vehicleId)).thenReturn(Optional.of(v));
        when(regionRepository.findByCityIgnoreCaseAndCountryCodeIgnoreCase("Pune", "IN"))
            .thenReturn(Optional.of(paused));

        RideRequest req = new RideRequest(
            vehicleId, "Pune", "Mumbai", "Swargate", "Dadar", "IN",
            18.52, 73.85, 19.07, 72.87,
            LocalDate.now().plusDays(1), LocalTime.of(8, 30), 2,
            new BigDecimal("400"), 150, 180, List.of(), List.of(), ""
        );

        ApiException ex = assertThrows(ApiException.class, () -> rideService.publishRide(driverId, req));
        assertEquals("BAD_REQUEST", ex.getCode());
        assertTrue(ex.getMessage().toLowerCase().contains("paused"));
    }

    @Test
    void publishBikeRideRejectsMoreThanOnePassenger() {
        UUID driverId = UUID.randomUUID();
        UUID vehicleId = UUID.randomUUID();
        Vehicle v = new Vehicle();
        v.setId(vehicleId);
        v.setOwnerId(driverId);
        v.setType("bike");
        v.setSeats(1);
        v.setApproved(false);
        v.setVerificationStatus("pending_verification");
        when(vehicleRepository.findById(vehicleId)).thenReturn(Optional.of(v));
        when(regionRepository.findByCityIgnoreCaseAndCountryCodeIgnoreCase("Pune", "IN"))
            .thenReturn(Optional.empty());

        RideRequest req = new RideRequest(
            vehicleId, "Pune", "Lonavala", "FC Road", "Station", "IN",
            18.52, 73.85, 18.75, 73.41,
            LocalDate.now().plusDays(1), LocalTime.of(7, 0), 2,
            new BigDecimal("200"), 65, 90, List.of("Helmet"), List.of(), ""
        );

        ApiException ex = assertThrows(ApiException.class, () -> rideService.publishRide(driverId, req));
        assertEquals("BAD_REQUEST", ex.getCode());
    }

    @Test
    void reserveSeatsPreventsOverbooking() {
        UUID rideId = UUID.randomUUID();
        Ride ride = new Ride();
        ride.setId(rideId);
        ride.setStatus("ACTIVE");
        ride.setSeatsTotal(3);
        ride.setSeatsBooked(2);
        when(rideRepository.findByIdForUpdate(rideId)).thenReturn(Optional.of(ride));

        ApiException ex = assertThrows(ApiException.class, () -> rideService.reserveSeats(rideId, 2));
        assertEquals("CONFLICT", ex.getCode());
    }

    @Test
    void reserveAndReleaseSeatsUpdateBookedCount() {
        UUID rideId = UUID.randomUUID();
        Ride ride = new Ride();
        ride.setId(rideId);
        ride.setDriverId(UUID.randomUUID());
        ride.setVehicleId(UUID.randomUUID());
        ride.setKind("carpool");
        ride.setFromCity("Pune");
        ride.setToCity("Mumbai");
        ride.setRideDate(LocalDate.now().plusDays(2));
        ride.setRideTime(LocalTime.of(9, 0));
        ride.setPricePerSeat(new BigDecimal("350"));
        ride.setStatus("ACTIVE");
        ride.setSeatsTotal(3);
        ride.setSeatsBooked(1);
        when(rideRepository.findByIdForUpdate(rideId)).thenReturn(Optional.of(ride));
        when(rideRepository.save(any(Ride.class))).thenAnswer(inv -> inv.getArgument(0));

        RideResponse afterReserve = rideService.reserveSeats(rideId, 2);
        assertEquals(3, afterReserve.seatsBooked());

        RideResponse afterRelease = rideService.releaseSeats(rideId, 1);
        assertEquals(2, afterRelease.seatsBooked());
    }
}
