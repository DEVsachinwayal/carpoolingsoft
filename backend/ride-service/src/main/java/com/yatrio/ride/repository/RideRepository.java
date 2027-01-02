package com.yatrio.ride.repository;

import com.yatrio.ride.entity.Ride;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface RideRepository extends JpaRepository<Ride, UUID> {
    List<Ride> findByDriverIdOrderByRideDateAscRideTimeAsc(UUID driverId);
    List<Ride> findByStatusOrderByRideDateAscRideTimeAsc(String status);
    boolean existsByVehicleIdAndDriverIdAndStatus(UUID vehicleId, UUID driverId, String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Ride r WHERE r.id = :id")
    Optional<Ride> findByIdForUpdate(UUID id);
}
