package com.yatrio.booking.repository;

import com.yatrio.booking.entity.Complaint;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComplaintRepository extends JpaRepository<Complaint, UUID> {
    List<Complaint> findAllByOrderByCreatedAtDesc();
    long countByStatus(String status);
}
