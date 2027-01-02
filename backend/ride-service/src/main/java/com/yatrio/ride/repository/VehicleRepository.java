package com.yatrio.ride.repository;

import com.yatrio.ride.entity.Vehicle;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {
    List<Vehicle> findByOwnerId(UUID ownerId);
    boolean existsByNumberIgnoreCase(String number);
}
