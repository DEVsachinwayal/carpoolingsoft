package com.yatrio.booking.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.yatrio.booking.client.RideClient;
import com.yatrio.booking.dto.BookingDtos.*;
import com.yatrio.booking.entity.Booking;
import com.yatrio.booking.repository.*;
import com.yatrio.common.exception.ApiException;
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
class BookingServiceTest {

    @Mock private BookingRepository bookingRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private ReviewRepository reviewRepository;
    @Mock private ComplaintRepository complaintRepository;
    @Mock private RideClient rideClient;

    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        bookingService = new BookingService(
            bookingRepository, paymentRepository, reviewRepository, complaintRepository, rideClient, ""
        );
    }

    private RideClient.RideSummary activeRide(UUID rideId, UUID driverId, String kind, int total, int booked) {
        return new RideClient.RideSummary(
            rideId, driverId, UUID.randomUUID(), kind, "Pune", "Mumbai",
            LocalDate.now().plusDays(1), LocalTime.of(9, 0),
            total, booked, new BigDecimal("450"), "active"
        );
    }

    @Test
    void createBookingBlocksOwnRide() {
        UUID userId = UUID.randomUUID();
        UUID rideId = UUID.randomUUID();
        when(rideClient.getRide(rideId)).thenReturn(activeRide(rideId, userId, "carpool", 3, 0));

        ApiException ex = assertThrows(ApiException.class, () ->
            bookingService.createBooking(userId, new CreateBookingRequest(rideId, 1, ""))
        );
        assertEquals("BAD_REQUEST", ex.getCode());
    }

    @Test
    void createBookingEnforcesBikeSinglePassengerLimit() {
        UUID passengerId = UUID.randomUUID();
        UUID driverId = UUID.randomUUID();
        UUID rideId = UUID.randomUUID();
        when(rideClient.getRide(rideId)).thenReturn(activeRide(rideId, driverId, "bikepool", 1, 0));

        ApiException ex = assertThrows(ApiException.class, () ->
            bookingService.createBooking(passengerId, new CreateBookingRequest(rideId, 2, ""))
        );
        assertEquals("BAD_REQUEST", ex.getCode());
    }

    @Test
    void createBookingCreatesPendingRequestWithCalculatedFare() {
        UUID passengerId = UUID.randomUUID();
        UUID driverId = UUID.randomUUID();
        UUID rideId = UUID.randomUUID();
        when(rideClient.getRide(rideId)).thenReturn(activeRide(rideId, driverId, "carpool", 3, 0));
        when(bookingRepository.existsByRideIdAndPassengerIdAndStatusIn(eq(rideId), eq(passengerId), any()))
            .thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(UUID.randomUUID());
            return b;
        });

        BookingResponse res = bookingService.createBooking(passengerId, new CreateBookingRequest(rideId, 2, "Near gate"));
        assertEquals("pending", res.status());
        assertEquals(new BigDecimal("900"), res.total());
    }

    @Test
    void acceptBookingReservesSeatsAndConfirms() {
        UUID driverId = UUID.randomUUID();
        UUID bookingId = UUID.randomUUID();
        UUID rideId = UUID.randomUUID();
        Booking b = new Booking();
        b.setId(bookingId);
        b.setRideId(rideId);
        b.setDriverId(driverId);
        b.setPassengerId(UUID.randomUUID());
        b.setSeats(2);
        b.setTotalFare(new BigDecimal("900"));
        b.setStatus("PENDING");

        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse res = bookingService.acceptBooking(driverId, bookingId);
        assertEquals("confirmed", res.status());
        verify(rideClient).reserveSeats(eq(rideId), eq(new RideClient.SeatPayload(2)));
    }

    @Test
    void acceptBookingRejectsUnauthorizedDriver() {
        UUID bookingId = UUID.randomUUID();
        Booking b = new Booking();
        b.setId(bookingId);
        b.setDriverId(UUID.randomUUID());
        b.setStatus("PENDING");
        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(b));

        ApiException ex = assertThrows(ApiException.class, () ->
            bookingService.acceptBooking(UUID.randomUUID(), bookingId)
        );
        assertEquals("FORBIDDEN", ex.getCode());
        verify(rideClient, never()).reserveSeats(any(), any());
    }

    @Test
    void cancelConfirmedBookingReleasesSeats() {
        UUID passengerId = UUID.randomUUID();
        UUID bookingId = UUID.randomUUID();
        UUID rideId = UUID.randomUUID();
        Booking b = new Booking();
        b.setId(bookingId);
        b.setRideId(rideId);
        b.setPassengerId(passengerId);
        b.setDriverId(UUID.randomUUID());
        b.setSeats(1);
        b.setTotalFare(new BigDecimal("450"));
        b.setStatus("CONFIRMED");

        when(bookingRepository.findById(bookingId)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse res = bookingService.cancelBooking(passengerId, bookingId);
        assertEquals("cancelled", res.status());
        verify(rideClient).releaseSeats(eq(rideId), eq(new RideClient.SeatPayload(1)));
    }

    @Test
    void reviewBlockedUnlessRideCompleted() {
        UUID authorId = UUID.randomUUID();
        UUID rideId = UUID.randomUUID();
        when(bookingRepository.existsByRideIdAndPassengerIdAndStatus(rideId, authorId, "COMPLETED"))
            .thenReturn(false);

        ApiException ex = assertThrows(ApiException.class, () ->
            bookingService.submitReview(authorId, new ReviewRequest(rideId, UUID.randomUUID(), "Asha", 5, 5, "Great"))
        );
        assertEquals("FORBIDDEN", ex.getCode());
    }

    @Test
    void razorpayVerifyFailsHonestlyWhenSecretNotConfigured() {
        ApiException ex = assertThrows(ApiException.class, () ->
            bookingService.verifyRazorpayPayment(
                UUID.randomUUID(),
                new PaymentVerifyRequest(UUID.randomUUID(), "order_1", "pay_1", "sig_1")
            )
        );
        assertEquals("BAD_REQUEST", ex.getCode());
        assertTrue(ex.getMessage().contains("RAZORPAY_KEY_SECRET"));
    }
}
