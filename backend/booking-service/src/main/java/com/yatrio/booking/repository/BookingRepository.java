package com.yatrio.booking.repository;

import com.yatrio.booking.entity.Booking;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, UUID> {
    List<Booking> findByPassengerIdOrderByCreatedAtDesc(UUID passengerId);
    List<Booking> findByDriverIdOrderByCreatedAtDesc(UUID driverId);
    List<Booking> findByRideId(UUID rideId);
    boolean existsByRideIdAndPassengerIdAndStatusIn(UUID rideId, UUID passengerId, List<String> statuses);
    boolean existsByRideIdAndPassengerIdAndStatus(UUID rideId, UUID passengerId, String status);
}
