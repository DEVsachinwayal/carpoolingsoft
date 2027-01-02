package com.yatrio.ride.repository;

import com.yatrio.ride.entity.Region;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RegionRepository extends JpaRepository<Region, UUID> {
    Optional<Region> findByCityIgnoreCaseAndCountryCodeIgnoreCase(String city, String countryCode);
}
