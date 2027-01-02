package com.yatrio.booking.repository;

import com.yatrio.booking.entity.Review;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
    List<Review> findByDriverIdOrderByCreatedAtDesc(UUID driverId);
    List<Review> findByAuthorIdOrderByCreatedAtDesc(UUID authorId);
}
