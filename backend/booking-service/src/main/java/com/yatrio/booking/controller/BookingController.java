package com.yatrio.booking.controller;

import com.yatrio.booking.dto.BookingDtos.*;
import com.yatrio.booking.entity.Complaint;
import com.yatrio.booking.entity.Review;
import com.yatrio.booking.service.BookingService;
import com.yatrio.common.exception.ApiException;
import com.yatrio.common.security.AuthUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/api/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse create(@Valid @RequestBody CreateBookingRequest req) {
        return bookingService.createBooking(requireUser(), req);
    }

    @GetMapping("/api/bookings/me")
    public List<BookingResponse> myBookings() {
        return bookingService.getMyBookings(requireUser());
    }

    @GetMapping("/api/bookings/driver")
    public List<BookingResponse> driverBookings() {
        return bookingService.getDriverBookings(requireUser());
    }

    @PostMapping("/api/bookings/{id}/accept")
    public BookingResponse accept(@PathVariable UUID id) {
        return bookingService.acceptBooking(requireUser(), id);
    }

    @PostMapping("/api/bookings/{id}/reject")
    public BookingResponse reject(@PathVariable UUID id) {
        return bookingService.rejectBooking(requireUser(), id);
    }

    @PostMapping("/api/bookings/{id}/cancel")
    public BookingResponse cancel(@PathVariable UUID id) {
        return bookingService.cancelBooking(requireUser(), id);
    }

    @PostMapping("/api/bookings/ride/{rideId}/complete")
    public Map<String, Boolean> completeForRide(@PathVariable UUID rideId) {
        bookingService.completeRideBookings(requireUser(), rideId);
        return Map.of("ok", true);
    }

    @GetMapping("/api/admin/bookings")
    @PreAuthorize("hasRole('ADMIN')")
    public List<BookingResponse> allBookings() {
        return bookingService.getAllBookings();
    }

    // ---- Payments ----
    @PostMapping("/api/payments/{bookingId}")
    public PaymentResponse initPayment(@PathVariable UUID bookingId, @RequestParam(defaultValue = "INR") String currency) {
        return bookingService.createPaymentRecord(requireUser(), bookingId, currency);
    }

    @PostMapping("/api/payments/verify")
    public PaymentResponse verify(@Valid @RequestBody PaymentVerifyRequest req) {
        return bookingService.verifyRazorpayPayment(requireUser(), req);
    }

    // ---- Reviews ----
    @PostMapping("/api/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public Review submitReview(@Valid @RequestBody ReviewRequest req) {
        return bookingService.submitReview(requireUser(), req);
    }

    @GetMapping("/api/reviews/driver/{driverId}")
    public List<Review> driverReviews(@PathVariable UUID driverId) {
        return bookingService.getReviewsForDriver(driverId);
    }

    @GetMapping("/api/reviews/mine")
    public List<Review> myReviews() {
        return bookingService.getReviewsByAuthor(requireUser());
    }

    // ---- Complaints ----
    @PostMapping("/api/complaints")
    @ResponseStatus(HttpStatus.CREATED)
    public Complaint report(@Valid @RequestBody ComplaintRequest req) {
        return bookingService.submitComplaint(requireUser(), req);
    }

    @GetMapping("/api/admin/complaints")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Complaint> allComplaints() {
        return bookingService.getAllComplaints();
    }

    @PatchMapping("/api/admin/complaints/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Complaint updateComplaint(@PathVariable UUID id, @Valid @RequestBody ComplaintStatusRequest req) {
        return bookingService.updateComplaintStatus(id, req.status());
    }

    @GetMapping("/api/admin/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Long> adminStats() {
        return bookingService.getAdminBookingStats();
    }

    private UUID requireUser() {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return userId;
    }
}
