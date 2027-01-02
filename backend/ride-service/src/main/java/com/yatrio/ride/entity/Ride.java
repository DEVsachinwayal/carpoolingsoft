package com.yatrio.ride.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "rides", indexes = {
    @Index(name = "idx_rides_driver", columnList = "driver_id"),
    @Index(name = "idx_rides_route_date", columnList = "country_code, from_city, to_city, ride_date")
})
public class Ride {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "driver_id", nullable = false)
    private UUID driverId;

    @Column(name = "vehicle_id", nullable = false)
    private UUID vehicleId;

    @Column(nullable = false, length = 15)
    private String kind; // carpool, bikepool

    @Column(name = "from_city", nullable = false, length = 120)
    private String fromCity;

    @Column(name = "to_city", nullable = false, length = 120)
    private String toCity;

    @Column(name = "from_point", length = 200)
    private String fromPoint;

    @Column(name = "to_point", length = 200)
    private String toPoint;

    @Column(name = "country_code", nullable = false, length = 2)
    private String countryCode = "IN";

    private Double fromLat;
    private Double fromLon;
    private Double toLat;
    private Double toLon;

    @Column(name = "ride_date", nullable = false)
    private LocalDate rideDate;

    @Column(name = "ride_time", nullable = false)
    private LocalTime rideTime;

    @Column(nullable = false)
    private int seatsTotal;

    @Column(nullable = false)
    private int seatsBooked = 0;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerSeat;

    private int distanceKm = 100;
    private int durationMins = 180;

    @Column(length = 400)
    private String amenities = ""; // comma-separated

    @Column(length = 500)
    private String stops = ""; // comma-separated intermediate stops

    @Column(length = 600)
    private String note = "";

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE"; // ACTIVE, CANCELLED, COMPLETED

    // Prevents lost updates when multiple passengers request/confirm seats concurrently.
    @Version
    private Long version;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() { this.updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getDriverId() { return driverId; }
    public void setDriverId(UUID driverId) { this.driverId = driverId; }
    public UUID getVehicleId() { return vehicleId; }
    public void setVehicleId(UUID vehicleId) { this.vehicleId = vehicleId; }
    public String getKind() { return kind; }
    public void setKind(String kind) { this.kind = kind; }
    public String getFromCity() { return fromCity; }
    public void setFromCity(String fromCity) { this.fromCity = fromCity; }
    public String getToCity() { return toCity; }
    public void setToCity(String toCity) { this.toCity = toCity; }
    public String getFromPoint() { return fromPoint; }
    public void setFromPoint(String fromPoint) { this.fromPoint = fromPoint; }
    public String getToPoint() { return toPoint; }
    public void setToPoint(String toPoint) { this.toPoint = toPoint; }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
    public Double getFromLat() { return fromLat; }
    public void setFromLat(Double fromLat) { this.fromLat = fromLat; }
    public Double getFromLon() { return fromLon; }
    public void setFromLon(Double fromLon) { this.fromLon = fromLon; }
    public Double getToLat() { return toLat; }
    public void setToLat(Double toLat) { this.toLat = toLat; }
    public Double getToLon() { return toLon; }
    public void setToLon(Double toLon) { this.toLon = toLon; }
    public LocalDate getRideDate() { return rideDate; }
    public void setRideDate(LocalDate rideDate) { this.rideDate = rideDate; }
    public LocalTime getRideTime() { return rideTime; }
    public void setRideTime(LocalTime rideTime) { this.rideTime = rideTime; }
    public int getSeatsTotal() { return seatsTotal; }
    public void setSeatsTotal(int seatsTotal) { this.seatsTotal = seatsTotal; }
    public int getSeatsBooked() { return seatsBooked; }
    public void setSeatsBooked(int seatsBooked) { this.seatsBooked = seatsBooked; }
    public BigDecimal getPricePerSeat() { return pricePerSeat; }
    public void setPricePerSeat(BigDecimal pricePerSeat) { this.pricePerSeat = pricePerSeat; }
    public int getDistanceKm() { return distanceKm; }
    public void setDistanceKm(int distanceKm) { this.distanceKm = distanceKm; }
    public int getDurationMins() { return durationMins; }
    public void setDurationMins(int durationMins) { this.durationMins = durationMins; }
    public String getAmenities() { return amenities; }
    public void setAmenities(String amenities) { this.amenities = amenities; }
    public String getStops() { return stops; }
    public void setStops(String stops) { this.stops = stops; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
