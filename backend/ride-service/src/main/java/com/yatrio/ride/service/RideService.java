package com.yatrio.ride.service;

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
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RideService {

    private final RideRepository rideRepository;
    private final VehicleRepository vehicleRepository;
    private final RegionRepository regionRepository;

    public RideService(
        RideRepository rideRepository,
        VehicleRepository vehicleRepository,
        RegionRepository regionRepository
    ) {
        this.rideRepository = rideRepository;
        this.vehicleRepository = vehicleRepository;
        this.regionRepository = regionRepository;
    }

    // ---- Vehicles ----
    public List<VehicleResponse> getMyVehicles(UUID ownerId) {
        return vehicleRepository.findByOwnerId(ownerId).stream().map(this::toVehicleDto).toList();
    }

    public List<VehicleResponse> getApprovedVehiclesForDriver(UUID ownerId) {
        // Return all driver vehicles with accurate verification badges (never hide unverified vehicles).
        return vehicleRepository.findByOwnerId(ownerId).stream()
            .map(this::toVehicleDto)
            .toList();
    }

    @Transactional
    public VehicleResponse addVehicle(UUID ownerId, VehicleRequest req) {
        String type = req.type().trim().toLowerCase();
        if (!List.of("car", "bike").contains(type)) {
            throw ApiException.badRequest("Vehicle type must be car or bike.");
        }
        // Strict bikepooling rule enforced on backend
        if ("bike".equals(type) && req.seats() != 1) {
            throw ApiException.badRequest("A bike ride allows a maximum of 1 passenger seat.");
        }
        String plate = req.number().trim().toUpperCase();
        if (vehicleRepository.existsByNumberIgnoreCase(plate)) {
            throw ApiException.conflict("A vehicle with this number plate is already registered.");
        }

        Vehicle v = new Vehicle();
        v.setOwnerId(ownerId);
        v.setType(type);
        v.setName(req.name().trim());
        v.setNumber(plate);
        v.setSeats("bike".equals(type) ? 1 : req.seats());
        v.setColor(req.color() == null ? "" : req.color().trim());
        v.setPhoto(req.photo() == null ? "" : req.photo().trim());
        applyDocumentFields(v, req);
        // Verification is independent from ride publishing and is never auto-marked verified.
        v.setApproved(false);
        v.setVerificationStatus(deriveInitialVerificationStatus(v));
        v.setVerificationReason(null);
        return toVehicleDto(vehicleRepository.save(v));
    }

    @Transactional
    public VehicleResponse updateVehicle(UUID ownerId, UUID vehicleId, VehicleRequest req) {
        Vehicle v = vehicleRepository.findById(vehicleId)
            .orElseThrow(() -> ApiException.notFound("Vehicle not found."));
        if (!v.getOwnerId().equals(ownerId)) {
            throw ApiException.forbidden("You can only edit your own vehicle.");
        }
        String type = req.type().trim().toLowerCase();
        if (!List.of("car", "bike").contains(type)) {
            throw ApiException.badRequest("Vehicle type must be car or bike.");
        }
        if ("bike".equals(type) && req.seats() != 1) {
            throw ApiException.badRequest("A bike ride allows a maximum of 1 passenger seat.");
        }
        String plate = req.number().trim().toUpperCase();
        if (!plate.equalsIgnoreCase(v.getNumber()) && vehicleRepository.existsByNumberIgnoreCase(plate)) {
            throw ApiException.conflict("A vehicle with this number plate is already registered.");
        }
        boolean needsReverification = !plate.equalsIgnoreCase(v.getNumber())
            || !type.equalsIgnoreCase(v.getType())
            || v.getSeats() != ("bike".equals(type) ? 1 : req.seats())
            || !Objects.equals(nullToEmpty(req.rcNumber()), nullToEmpty(v.getRcNumber()))
            || !Objects.equals(nullToEmpty(req.insuranceNumber()), nullToEmpty(v.getInsuranceNumber()))
            || !Objects.equals(req.rcExpiryDate(), v.getRcExpiryDate())
            || !Objects.equals(req.insuranceExpiryDate(), v.getInsuranceExpiryDate());

        v.setType(type);
        v.setName(req.name().trim());
        v.setNumber(plate);
        v.setSeats("bike".equals(type) ? 1 : req.seats());
        v.setColor(req.color() == null ? "" : req.color().trim());
        if (req.photo() != null && !req.photo().isBlank()) {
            v.setPhoto(req.photo().trim());
        }
        applyDocumentFields(v, req);
        if (needsReverification) {
            v.setApproved(false); // Document/identity changes require fresh verification
            v.setVerificationStatus(deriveInitialVerificationStatus(v));
            v.setVerificationReason(null);
        }
        return toVehicleDto(vehicleRepository.save(v));
    }

    @Transactional
    public void removeVehicle(UUID ownerId, UUID vehicleId) {
        Vehicle v = vehicleRepository.findById(vehicleId)
            .orElseThrow(() -> ApiException.notFound("Vehicle not found."));
        if (!v.getOwnerId().equals(ownerId)) {
            throw ApiException.forbidden("You can only remove your own vehicle.");
        }
        if (rideRepository.existsByVehicleIdAndDriverIdAndStatus(vehicleId, ownerId, "ACTIVE")) {
            throw ApiException.conflict("Cancel or complete active rides on this vehicle first.");
        }
        vehicleRepository.delete(v);
    }

    public List<VehicleResponse> getAllVehicles() {
        return vehicleRepository.findAll().stream().map(this::toVehicleDto).toList();
    }

    @Transactional
    public VehicleResponse setVehicleApproval(UUID vehicleId, boolean approved) {
        return updateVehicleVerification(vehicleId, approved ? "verified" : "pending_verification", null);
    }

    @Transactional
    public VehicleResponse updateVehicleVerification(UUID vehicleId, String status, String reason) {
        String normalized = status == null ? "pending_verification" : status.trim().toLowerCase();
        if ("pending".equals(normalized)) normalized = "pending_verification";
        if (!List.of("not_submitted", "pending_verification", "verified", "rejected", "expired").contains(normalized)) {
            throw ApiException.badRequest("Invalid verification status.");
        }
        Vehicle v = vehicleRepository.findById(vehicleId)
            .orElseThrow(() -> ApiException.notFound("Vehicle not found."));
        v.setVerificationStatus(normalized);
        v.setApproved("verified".equals(normalized));
        if ("rejected".equals(normalized) || "expired".equals(normalized)) {
            v.setVerificationReason(reason == null || reason.isBlank() ? "Review required." : reason.trim());
        } else {
            v.setVerificationReason(null);
        }
        return toVehicleDto(vehicleRepository.save(v));
    }

    // ---- Rides ----
    public List<RideResponse> searchRides(
        String from, String to, LocalDate date, String kind,
        String countryCode, BigDecimal maxPrice, Integer minSeats, String sort
    ) {
        String f = from == null ? "" : from.trim().toLowerCase();
        String t = to == null ? "" : to.trim().toLowerCase();
        String cc = countryCode == null || countryCode.isBlank() ? "ALL" : countryCode.trim().toUpperCase();
        String k = kind == null || kind.isBlank() ? "all" : kind.trim().toLowerCase();

        List<Ride> filtered = rideRepository.findByStatusOrderByRideDateAscRideTimeAsc("ACTIVE").stream()
            .filter(r -> "ALL".equals(cc) || cc.equalsIgnoreCase(r.getCountryCode()))
            .filter(r -> f.isEmpty() || containsIgnoreCase(r.getFromCity(), f) || containsIgnoreCase(r.getFromPoint(), f))
            .filter(r -> t.isEmpty() || containsIgnoreCase(r.getToCity(), t) || containsIgnoreCase(r.getToPoint(), t))
            .filter(r -> date == null || date.equals(r.getRideDate()))
            .filter(r -> "all".equals(k) || k.equalsIgnoreCase(r.getKind()))
            .filter(r -> maxPrice == null || r.getPricePerSeat().compareTo(maxPrice) <= 0)
            .filter(r -> minSeats == null || (r.getSeatsTotal() - r.getSeatsBooked()) >= minSeats)
            .toList();

        List<Ride> mutable = new ArrayList<>(filtered);
        if ("priceLow".equals(sort)) {
            mutable.sort(Comparator.comparing(Ride::getPricePerSeat));
        } else if ("priceHigh".equals(sort)) {
            mutable.sort(Comparator.comparing(Ride::getPricePerSeat).reversed());
        } else if ("seats".equals(sort)) {
            mutable.sort(Comparator.comparingInt((Ride r) -> r.getSeatsTotal() - r.getSeatsBooked()).reversed());
        }
        return mutable.stream().map(this::toRideDto).toList();
    }

    public RideResponse getRide(UUID rideId) {
        Ride r = rideRepository.findById(rideId)
            .orElseThrow(() -> ApiException.notFound("Ride not found."));
        return toRideDto(r);
    }

    public List<RideResponse> getMyRides(UUID driverId) {
        return rideRepository.findByDriverIdOrderByRideDateAscRideTimeAsc(driverId).stream()
            .map(this::toRideDto).toList();
    }

    public List<RideResponse> getAllRides() {
        return rideRepository.findAll().stream().map(this::toRideDto).toList();
    }

    @Transactional
    public RideResponse publishRide(UUID driverId, RideRequest req) {
        if (req.from().trim().equalsIgnoreCase(req.to().trim())) {
            throw ApiException.badRequest("Origin and destination must be different.");
        }
        if (req.date().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Pick today or a future date.");
        }

        Vehicle vehicle = vehicleRepository.findById(req.vehicleId())
            .orElseThrow(() -> ApiException.notFound("Vehicle not found."));
        if (!vehicle.getOwnerId().equals(driverId)) {
            throw ApiException.forbidden("That vehicle does not belong to you.");
        }

        // Independent document & legal eligibility checks (manual admin approval is NOT required to publish).
        String eligibilityBlock = getEligibilityBlockReason(vehicle);
        if (eligibilityBlock != null) {
            throw ApiException.badRequest(eligibilityBlock);
        }

        String countryCode = req.countryCode() == null || req.countryCode().isBlank() ? "IN" : req.countryCode().trim().toUpperCase();
        regionRepository.findByCityIgnoreCaseAndCountryCodeIgnoreCase(req.from().trim(), countryCode)
            .filter(region -> !region.isActive())
            .ifPresent(region -> {
                throw ApiException.badRequest(
                    "Ride publishing from " + region.getCity() + " (" + region.getCountryCode() + ") is currently paused in this region."
                );
            });

        boolean isBike = "bike".equalsIgnoreCase(vehicle.getType());
        int seats = isBike ? 1 : (req.seatsTotal() == null ? vehicle.getSeats() : req.seatsTotal());
        if (isBike && req.seatsTotal() != null && req.seatsTotal() != 1) {
            throw ApiException.badRequest("A bikepool ride allows a maximum of 1 passenger.");
        }
        if (seats < 1 || seats > vehicle.getSeats()) {
            throw ApiException.badRequest("Seats cannot exceed your vehicle capacity (" + vehicle.getSeats() + ").");
        }

        Ride ride = new Ride();
        ride.setDriverId(driverId);
        ride.setVehicleId(vehicle.getId());
        ride.setKind(isBike ? "bikepool" : "carpool");
        ride.setFromCity(req.from().trim());
        ride.setToCity(req.to().trim());
        ride.setFromPoint(req.fromPoint() == null || req.fromPoint().isBlank() ? req.from().trim() : req.fromPoint().trim());
        ride.setToPoint(req.toPoint() == null || req.toPoint().isBlank() ? req.to().trim() : req.toPoint().trim());
        ride.setCountryCode(req.countryCode() == null || req.countryCode().isBlank() ? "IN" : req.countryCode().trim().toUpperCase());
        ride.setFromLat(req.fromLat());
        ride.setFromLon(req.fromLon());
        ride.setToLat(req.toLat());
        ride.setToLon(req.toLon());
        ride.setRideDate(req.date());
        ride.setRideTime(req.time());
        ride.setSeatsTotal(seats);
        ride.setSeatsBooked(0);
        ride.setPricePerSeat(req.pricePerSeat());
        ride.setDistanceKm(req.distanceKm() == null ? 100 : req.distanceKm());
        ride.setDurationMins(req.durationMins() == null ? 180 : req.durationMins());
        ride.setAmenities(req.amenities() == null ? "" : String.join(",", req.amenities()));
        ride.setStops(req.stops() == null ? "" : String.join(",", req.stops()));
        ride.setNote(req.note() == null ? "" : req.note().trim());
        ride.setStatus("ACTIVE");
        return toRideDto(rideRepository.save(ride));
    }

    @Transactional
    public RideResponse updateRide(UUID driverId, UUID rideId, RideUpdateRequest req) {
        Ride ride = rideRepository.findById(rideId)
            .orElseThrow(() -> ApiException.notFound("Ride not found."));
        if (!ride.getDriverId().equals(driverId)) {
            throw ApiException.forbidden("You can only edit your own rides.");
        }
        if (req.date() != null && req.date().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Pick today or a future date.");
        }
        if (req.seatsTotal() != null) {
            if ("bikepool".equalsIgnoreCase(ride.getKind()) && req.seatsTotal() != 1) {
                throw ApiException.badRequest("A bikepool ride allows a maximum of 1 passenger.");
            }
            if (req.seatsTotal() < ride.getSeatsBooked()) {
                throw ApiException.conflict("Cannot reduce total seats below already booked seats (" + ride.getSeatsBooked() + ").");
            }
            ride.setSeatsTotal(req.seatsTotal());
        }
        if (req.from() != null) ride.setFromCity(req.from().trim());
        if (req.to() != null) ride.setToCity(req.to().trim());
        if (req.fromPoint() != null) ride.setFromPoint(req.fromPoint().trim());
        if (req.toPoint() != null) ride.setToPoint(req.toPoint().trim());
        if (req.date() != null) ride.setRideDate(req.date());
        if (req.time() != null) ride.setRideTime(req.time());
        if (req.pricePerSeat() != null) ride.setPricePerSeat(req.pricePerSeat());
        if (req.distanceKm() != null) ride.setDistanceKm(req.distanceKm());
        if (req.durationMins() != null) ride.setDurationMins(req.durationMins());
        if (req.amenities() != null) ride.setAmenities(String.join(",", req.amenities()));
        if (req.stops() != null) ride.setStops(String.join(",", req.stops()));
        if (req.note() != null) ride.setNote(req.note().trim());
        return toRideDto(rideRepository.save(ride));
    }

    @Transactional
    public RideResponse changeRideStatus(UUID rideId, UUID requesterId, boolean admin, String status) {
        Ride ride = rideRepository.findById(rideId)
            .orElseThrow(() -> ApiException.notFound("Ride not found."));
        if (!admin && !ride.getDriverId().equals(requesterId)) {
            throw ApiException.forbidden("Not allowed to update this ride.");
        }
        String normalized = status.trim().toUpperCase();
        if (!List.of("ACTIVE", "CANCELLED", "COMPLETED").contains(normalized)) {
            throw ApiException.badRequest("Status must be ACTIVE, CANCELLED, or COMPLETED.");
        }
        ride.setStatus(normalized);
        return toRideDto(rideRepository.save(ride));
    }

    // Transaction-safe row-locked seat reservation (prevents overbooking under concurrency).
    @Transactional
    public RideResponse reserveSeats(UUID rideId, int seats) {
        Ride ride = rideRepository.findByIdForUpdate(rideId)
            .orElseThrow(() -> ApiException.notFound("Ride not found."));
        if (!"ACTIVE".equals(ride.getStatus())) {
            throw ApiException.conflict("This ride is no longer active.");
        }
        if (ride.getSeatsBooked() + seats > ride.getSeatsTotal()) {
            throw ApiException.conflict("Only " + (ride.getSeatsTotal() - ride.getSeatsBooked()) + " seat(s) left.");
        }
        ride.setSeatsBooked(ride.getSeatsBooked() + seats);
        return toRideDto(rideRepository.save(ride));
    }

    @Transactional
    public RideResponse releaseSeats(UUID rideId, int seats) {
        Ride ride = rideRepository.findByIdForUpdate(rideId)
            .orElseThrow(() -> ApiException.notFound("Ride not found."));
        ride.setSeatsBooked(Math.max(0, ride.getSeatsBooked() - seats));
        return toRideDto(rideRepository.save(ride));
    }

    // ---- Regions ----
    public List<Region> getRegions() {
        return regionRepository.findAll();
    }

    @Transactional
    public Region setRegionActive(UUID id, boolean active) {
        Region reg = regionRepository.findById(id)
            .orElseThrow(() -> ApiException.notFound("Region not found."));
        reg.setActive(active);
        return regionRepository.save(reg);
    }

    private boolean containsIgnoreCase(String source, String needle) {
        return source != null && source.toLowerCase().contains(needle);
    }

    private void applyDocumentFields(Vehicle v, VehicleRequest req) {
        v.setRcNumber(nullToEmpty(req.rcNumber()));
        v.setRcExpiryDate(req.rcExpiryDate());
        v.setInsuranceNumber(nullToEmpty(req.insuranceNumber()));
        v.setInsuranceExpiryDate(req.insuranceExpiryDate());
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private String deriveInitialVerificationStatus(Vehicle v) {
        LocalDate today = LocalDate.now();
        if ((v.getRcExpiryDate() != null && v.getRcExpiryDate().isBefore(today))
            || (v.getInsuranceExpiryDate() != null && v.getInsuranceExpiryDate().isBefore(today))) {
            return "expired";
        }
        boolean hasDocs = !nullToEmpty(v.getRcNumber()).isEmpty() || !nullToEmpty(v.getInsuranceNumber()).isEmpty();
        return hasDocs ? "pending_verification" : "not_submitted";
    }

    private String getEligibilityBlockReason(Vehicle v) {
        LocalDate today = LocalDate.now();
        if (v.getRcExpiryDate() != null && v.getRcExpiryDate().isBefore(today)) {
            return "Your vehicle RC expired on " + v.getRcExpiryDate() + ". Update your RC details before publishing a ride.";
        }
        if (v.getInsuranceExpiryDate() != null && v.getInsuranceExpiryDate().isBefore(today)) {
            return "Your vehicle insurance expired on " + v.getInsuranceExpiryDate() + ". Update your insurance details before publishing a ride.";
        }
        if ("expired".equalsIgnoreCase(v.getVerificationStatus())) {
            return "One or more vehicle documents are marked Expired. Please update them before publishing a ride.";
        }
        return null;
    }

    private VehicleResponse toVehicleDto(Vehicle v) {
        String effectiveStatus = v.getVerificationStatus() == null || v.getVerificationStatus().isBlank()
            ? (v.isApproved() ? "verified" : "not_submitted")
            : v.getVerificationStatus();
        String blockReason = getEligibilityBlockReason(v);
        if (blockReason != null && !"verified".equalsIgnoreCase(effectiveStatus)) {
            effectiveStatus = "expired";
        }
        boolean eligible = blockReason == null;
        return new VehicleResponse(
            v.getId(), v.getOwnerId(), v.getType(), v.getName(), v.getNumber(),
            v.getSeats(), v.getColor(), v.getPhoto(), v.isApproved(),
            effectiveStatus, v.getVerificationReason(),
            v.getRcNumber(), v.getRcExpiryDate(),
            v.getInsuranceNumber(), v.getInsuranceExpiryDate(),
            eligible, eligible ? "Eligible to publish rides" : blockReason
        );
    }

    private RideResponse toRideDto(Ride r) {
        List<String> amenities = r.getAmenities() == null || r.getAmenities().isBlank()
            ? List.of() : Arrays.asList(r.getAmenities().split(","));
        List<String> stops = r.getStops() == null || r.getStops().isBlank()
            ? List.of() : Arrays.asList(r.getStops().split(","));
        return new RideResponse(
            r.getId(), r.getDriverId(), r.getVehicleId(), r.getKind(),
            r.getFromCity(), r.getToCity(), r.getFromPoint(), r.getToPoint(),
            r.getCountryCode(), r.getFromLat(), r.getFromLon(), r.getToLat(), r.getToLon(),
            r.getRideDate(), r.getRideTime(), r.getSeatsTotal(), r.getSeatsBooked(),
            r.getPricePerSeat(), r.getDistanceKm(), r.getDurationMins(),
            amenities, stops, r.getNote(), r.getStatus().toLowerCase()
        );
    }
}
