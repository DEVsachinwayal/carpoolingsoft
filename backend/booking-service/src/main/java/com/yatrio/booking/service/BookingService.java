package com.yatrio.booking.service;

import com.yatrio.booking.client.RideClient;
import com.yatrio.booking.dto.BookingDtos.*;
import com.yatrio.booking.entity.*;
import com.yatrio.booking.repository.*;
import com.yatrio.common.exception.ApiException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final ReviewRepository reviewRepository;
    private final ComplaintRepository complaintRepository;
    private final RideClient rideClient;
    private final String razorpaySecret;

    public BookingService(
        BookingRepository bookingRepository,
        PaymentRepository paymentRepository,
        ReviewRepository reviewRepository,
        ComplaintRepository complaintRepository,
        RideClient rideClient,
        @Value("${razorpay.key-secret:}") String razorpaySecret
    ) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.reviewRepository = reviewRepository;
        this.complaintRepository = complaintRepository;
        this.rideClient = rideClient;
        this.razorpaySecret = razorpaySecret;
    }

    @Transactional
    public BookingResponse createBooking(UUID passengerId, CreateBookingRequest req) {
        RideClient.RideSummary ride = rideClient.getRide(req.rideId());
        if (ride == null) throw ApiException.notFound("Ride not found.");
        if (ride.driverId().equals(passengerId)) {
            throw ApiException.badRequest("You cannot book your own ride.");
        }
        if (!"active".equalsIgnoreCase(ride.status())) {
            throw ApiException.conflict("This ride is no longer accepting bookings.");
        }
        if (ride.date().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Cannot book a ride in the past.");
        }
        if ("bikepool".equalsIgnoreCase(ride.kind()) && req.seats() != 1) {
            throw ApiException.badRequest("A bikepool ride allows a maximum of 1 passenger.");
        }
        int remaining = ride.seatsTotal() - ride.seatsBooked();
        if (req.seats() > remaining) {
            throw ApiException.conflict("Only " + remaining + " seat(s) left on this ride.");
        }
        if (bookingRepository.existsByRideIdAndPassengerIdAndStatusIn(
            req.rideId(), passengerId, List.of("PENDING", "CONFIRMED"))) {
            throw ApiException.conflict("You already have an active request for this ride.");
        }

        Booking b = new Booking();
        b.setRideId(ride.id());
        b.setPassengerId(passengerId);
        b.setDriverId(ride.driverId());
        b.setSeats(req.seats());
        b.setTotalFare(ride.pricePerSeat().multiply(BigDecimal.valueOf(req.seats())));
        b.setStatus("PENDING");
        b.setNote(req.note() == null ? "" : req.note().trim());
        return toDto(bookingRepository.save(b));
    }

    @Transactional
    public BookingResponse acceptBooking(UUID driverId, UUID bookingId) {
        Booking b = bookingRepository.findById(bookingId)
            .orElseThrow(() -> ApiException.notFound("Booking not found."));
        if (!b.getDriverId().equals(driverId)) {
            throw ApiException.forbidden("Only the ride driver can accept this request.");
        }
        if (!"PENDING".equals(b.getStatus())) {
            throw ApiException.conflict("Only PENDING requests can be accepted.");
        }

        // Row-locked atomic seat reservation in ride-service prevents overbooking.
        rideClient.reserveSeats(b.getRideId(), new RideClient.SeatPayload(b.getSeats()));
        b.setStatus("CONFIRMED");
        return toDto(bookingRepository.save(b));
    }

    @Transactional
    public BookingResponse rejectBooking(UUID driverId, UUID bookingId) {
        Booking b = bookingRepository.findById(bookingId)
            .orElseThrow(() -> ApiException.notFound("Booking not found."));
        if (!b.getDriverId().equals(driverId)) {
            throw ApiException.forbidden("Only the ride driver can reject this request.");
        }
        if (List.of("CANCELLED", "COMPLETED", "REJECTED").contains(b.getStatus())) {
            throw ApiException.conflict("Cannot reject a " + b.getStatus() + " booking.");
        }
        boolean wasConfirmed = "CONFIRMED".equals(b.getStatus());
        b.setStatus("REJECTED");
        Booking saved = bookingRepository.save(b);
        if (wasConfirmed) {
            rideClient.releaseSeats(b.getRideId(), new RideClient.SeatPayload(b.getSeats()));
        }
        return toDto(saved);
    }

    @Transactional
    public BookingResponse cancelBooking(UUID passengerId, UUID bookingId) {
        Booking b = bookingRepository.findById(bookingId)
            .orElseThrow(() -> ApiException.notFound("Booking not found."));
        if (!b.getPassengerId().equals(passengerId)) {
            throw ApiException.forbidden("You can only cancel your own booking.");
        }
        if ("COMPLETED".equals(b.getStatus()) || "CANCELLED".equals(b.getStatus())) {
            throw ApiException.conflict("Booking cannot be cancelled in status " + b.getStatus());
        }
        boolean wasConfirmed = "CONFIRMED".equals(b.getStatus());
        b.setStatus("CANCELLED");
        Booking saved = bookingRepository.save(b);
        if (wasConfirmed) {
            rideClient.releaseSeats(b.getRideId(), new RideClient.SeatPayload(b.getSeats()));
        }
        return toDto(saved);
    }

    @Transactional
    public void completeRideBookings(UUID driverId, UUID rideId) {
        RideClient.RideSummary ride = rideClient.getRide(rideId);
        if (!ride.driverId().equals(driverId)) {
            throw ApiException.forbidden("Only the driver can complete bookings for this ride.");
        }
        List<Booking> list = bookingRepository.findByRideId(rideId);
        for (Booking b : list) {
            if ("CONFIRMED".equals(b.getStatus())) {
                b.setStatus("COMPLETED");
                bookingRepository.save(b);
            }
        }
    }

    public List<BookingResponse> getMyBookings(UUID passengerId) {
        return bookingRepository.findByPassengerIdOrderByCreatedAtDesc(passengerId).stream()
            .map(this::toDto).toList();
    }

    public List<BookingResponse> getDriverBookings(UUID driverId) {
        return bookingRepository.findByDriverIdOrderByCreatedAtDesc(driverId).stream()
            .map(this::toDto).toList();
    }

    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAll().stream().map(this::toDto).toList();
    }

    // ---- Payment Records (Razorpay test mode with server-side HMAC verification) ----
    @Transactional
    public PaymentResponse createPaymentRecord(UUID userId, UUID bookingId, String currency) {
        Booking b = bookingRepository.findById(bookingId)
            .orElseThrow(() -> ApiException.notFound("Booking not found."));
        if (!b.getPassengerId().equals(userId)) {
            throw ApiException.forbidden("Not allowed.");
        }
        PaymentRecord p = paymentRepository.findByBookingId(bookingId).orElseGet(PaymentRecord::new);
        p.setBookingId(bookingId);
        p.setAmount(b.getTotalFare());
        p.setCurrency(currency == null ? "INR" : currency.toUpperCase());
        p.setStatus(razorpaySecret.isBlank() ? "AWAITING_PROVIDER" : "PENDING");
        return toPaymentDto(paymentRepository.save(p));
    }

    @Transactional
    public PaymentResponse verifyRazorpayPayment(UUID userId, PaymentVerifyRequest req) {
        if (razorpaySecret == null || razorpaySecret.isBlank()) {
            throw ApiException.badRequest("Payment verification unavailable: RAZORPAY_KEY_SECRET is not configured.");
        }
        PaymentRecord p = paymentRepository.findByBookingId(req.bookingId())
            .orElseThrow(() -> ApiException.notFound("Payment record not found."));
        String payload = req.razorpayOrderId() + "|" + req.razorpayPaymentId();
        String expected = hmacSha256Hex(payload, razorpaySecret);
        if (!expected.equals(req.razorpaySignature())) {
            p.setStatus("FAILED");
            paymentRepository.save(p);
            throw ApiException.badRequest("Payment signature verification failed.");
        }
        p.setProviderOrderId(req.razorpayOrderId());
        p.setProviderPaymentId(req.razorpayPaymentId());
        p.setStatus("VERIFIED");
        return toPaymentDto(paymentRepository.save(p));
    }

    // ---- Reviews (only eligible passengers on COMPLETED rides) ----
    @Transactional
    public Review submitReview(UUID authorId, ReviewRequest req) {
        boolean completed = bookingRepository.existsByRideIdAndPassengerIdAndStatus(
            req.rideId(), authorId, "COMPLETED");
        if (!completed) {
            throw ApiException.forbidden("You can only review a driver after completing the ride.");
        }
        Review r = new Review();
        r.setRideId(req.rideId());
        r.setDriverId(req.driverId());
        r.setAuthorId(authorId);
        r.setAuthorName(req.authorName().trim());
        r.setRating(req.rating());
        r.setVehicleRating(req.vehicleRating());
        r.setComment(req.comment() == null ? "" : req.comment().trim());
        return reviewRepository.save(r);
    }

    public List<Review> getReviewsForDriver(UUID driverId) {
        return reviewRepository.findByDriverIdOrderByCreatedAtDesc(driverId);
    }

    public List<Review> getReviewsByAuthor(UUID authorId) {
        return reviewRepository.findByAuthorIdOrderByCreatedAtDesc(authorId);
    }

    // ---- Complaints ----
    @Transactional
    public Complaint submitComplaint(UUID reporterId, ComplaintRequest req) {
        Complaint c = new Complaint();
        c.setRideId(req.rideId());
        c.setReporterId(reporterId);
        c.setAgainst(req.against().trim());
        c.setSubject(req.subject().trim());
        c.setMessage(req.message().trim());
        c.setStatus("open");
        return complaintRepository.save(c);
    }

    public List<Complaint> getAllComplaints() {
        return complaintRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public Complaint updateComplaintStatus(UUID id, String status) {
        String s = status.trim().toLowerCase();
        if (!List.of("open", "resolved").contains(s)) {
            throw ApiException.badRequest("Status must be open or resolved.");
        }
        Complaint c = complaintRepository.findById(id)
            .orElseThrow(() -> ApiException.notFound("Complaint not found."));
        c.setStatus(s);
        return complaintRepository.save(c);
    }

    public Map<String, Long> getAdminBookingStats() {
        return Map.of(
            "totalBookings", bookingRepository.count(),
            "openComplaints", complaintRepository.countByStatus("open")
        );
    }

    private String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC calculation failed.", ex);
        }
    }

    private BookingResponse toDto(Booking b) {
        return new BookingResponse(
            b.getId(), b.getRideId(), b.getPassengerId(), b.getDriverId(),
            b.getSeats(), b.getTotalFare(), b.getStatus().toLowerCase(),
            b.getNote(), b.getCreatedAt()
        );
    }

    private PaymentResponse toPaymentDto(PaymentRecord p) {
        return new PaymentResponse(
            p.getId(), p.getBookingId(), p.getAmount(), p.getCurrency(),
            p.getProviderOrderId(), p.getProviderPaymentId(), p.getStatus()
        );
    }
}
