package com.yatrio.ride.config;

import com.yatrio.ride.entity.Region;
import com.yatrio.ride.repository.RegionRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class DevDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final RegionRepository regionRepository;

    public DevDataSeeder(RegionRepository regionRepository) {
        this.regionRepository = regionRepository;
    }

    @Override
    public void run(String... args) {
        if (regionRepository.count() > 0) {
            return;
        }
        List<Region> regions = List.of(
            region("Pune", "Maharashtra", "IN", true),
            region("Mumbai", "Maharashtra", "IN", true),
            region("Bengaluru", "Karnataka", "IN", true),
            region("Delhi", "Delhi", "IN", true),
            region("Kabul", "Kabul", "AF", true),
            region("Herat", "Herat", "AF", true),
            region("Lahore", "Punjab", "PK", true),
            region("New York", "New York", "US", true),
            region("London", "England", "GB", true)
        );
        regionRepository.saveAll(regions);
        log.info("Seeded {} dev regions.", regions.size());
    }

    private Region region(String city, String state, String countryCode, boolean active) {
        Region r = new Region();
        r.setCity(city);
        r.setState(state);
        r.setCountryCode(countryCode);
        r.setActive(active);
        return r;
    }
}
