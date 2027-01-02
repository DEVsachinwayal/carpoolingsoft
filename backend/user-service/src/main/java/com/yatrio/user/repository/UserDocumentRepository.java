package com.yatrio.user.repository;

import com.yatrio.user.entity.UserDocument;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserDocumentRepository extends JpaRepository<UserDocument, UUID> {
    List<UserDocument> findByUserId(UUID userId);
    Optional<UserDocument> findByUserIdAndTypeIgnoreCase(UUID userId, String type);
    long countByStatus(String status);
}
