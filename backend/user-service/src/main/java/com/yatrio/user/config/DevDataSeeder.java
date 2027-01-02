package com.yatrio.user.config;

import com.yatrio.user.entity.User;
import com.yatrio.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class DevDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String demoUserPassword;
    private final String demoAdminPassword;

    public DevDataSeeder(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        @Value("${yatrio.seed.user-password:user123}") String demoUserPassword,
        @Value("${yatrio.seed.admin-password:admin123}") String demoAdminPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.demoUserPassword = demoUserPassword;
        this.demoAdminPassword = demoAdminPassword;
    }

    @Override
    public void run(String... args) {
        seedUser("Aarav Kulkarni", "user@yatrio.in", "+91 98220 11223", demoUserPassword, "USER", "Pune", "IN", true, 4.8, 14);
        seedUser("YATRIO Admin", "admin@yatrio.in", "+91 98220 00001", demoAdminPassword, "ADMIN", "Mumbai", "IN", true, 5.0, 0);
    }

    private void seedUser(
        String name, String email, String phone, String rawPassword,
        String role, String city, String countryCode, boolean verified, double rating, int trips
    ) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPhone(phone);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setCity(city);
        u.setCountryCode(countryCode);
        u.setVerified(verified);
        u.setRating(rating);
        u.setTrips(trips);
        userRepository.save(u);
        log.info("Seeded dev account: {} ({})", email, role);
    }
}
