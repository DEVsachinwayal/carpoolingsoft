package com.yatrio.ride.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "vehicles", indexes = @Index(name = "idx_vehicles_owner", columnList = "owner_id"))
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 10)
    private String type; // car, bike

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "number_plate", nullable = false, unique = true, length = 30)
    private String number;

    @Column(nullable = false)
    private int seats;

    @Column(length = 40)
    private String color = "";

    @Column(length = 400)
    private String photo = "";

    @Column(nullable = false)
    private boolean approved = false; // True ONLY when admin manually marks verified

    @Column(name = "verification_status", nullable = false, length = 30)
    private String verificationStatus = "not_submitted"; // not_submitted, pending_verification, verified, rejected, expired

    @Column(name = "verification_reason", length = 300)
    private String verificationReason;

    @Column(name = "rc_number", length = 80)
    private String rcNumber = "";

    @Column(name = "rc_expiry_date")
    private LocalDate rcExpiryDate;

    @Column(name = "insurance_number", length = 80)
    private String insuranceNumber = "";

    @Column(name = "insurance_expiry_date")
    private LocalDate insuranceExpiryDate;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() { this.updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getOwnerId() { return ownerId; }
    public void setOwnerId(UUID ownerId) { this.ownerId = ownerId; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getNumber() { return number; }
    public void setNumber(String number) { this.number = number; }
    public int getSeats() { return seats; }
    public void setSeats(int seats) { this.seats = seats; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public String getPhoto() { return photo; }
    public void setPhoto(String photo) { this.photo = photo; }
    public boolean isApproved() { return approved; }
    public void setApproved(boolean approved) { this.approved = approved; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
    public String getVerificationReason() { return verificationReason; }
    public void setVerificationReason(String verificationReason) { this.verificationReason = verificationReason; }
    public String getRcNumber() { return rcNumber; }
    public void setRcNumber(String rcNumber) { this.rcNumber = rcNumber; }
    public LocalDate getRcExpiryDate() { return rcExpiryDate; }
    public void setRcExpiryDate(LocalDate rcExpiryDate) { this.rcExpiryDate = rcExpiryDate; }
    public String getInsuranceNumber() { return insuranceNumber; }
    public void setInsuranceNumber(String insuranceNumber) { this.insuranceNumber = insuranceNumber; }
    public LocalDate getInsuranceExpiryDate() { return insuranceExpiryDate; }
    public void setInsuranceExpiryDate(LocalDate insuranceExpiryDate) { this.insuranceExpiryDate = insuranceExpiryDate; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
