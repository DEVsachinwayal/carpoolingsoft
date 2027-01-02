package com.yatrio.user.service;

import com.yatrio.common.exception.ApiException;
import com.yatrio.user.dto.UserDtos.*;
import com.yatrio.user.entity.User;
import com.yatrio.user.entity.UserDocument;
import com.yatrio.user.mapper.UserMapper;
import com.yatrio.user.repository.UserDocumentRepository;
import com.yatrio.user.repository.UserRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserDocumentRepository documentRepository;

    public UserService(UserRepository userRepository, UserDocumentRepository documentRepository) {
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
    }

    public UserResponse getById(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("User not found."));
        return UserMapper.toResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(UUID userId, UpdateProfileRequest req) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("User not found."));
        user.setName(req.name().trim());
        if (req.phone() != null) user.setPhone(req.phone().trim());
        if (req.gender() != null) user.setGender(req.gender().trim());
        if (req.bio() != null) user.setBio(req.bio().trim());
        if (req.city() != null) user.setCity(req.city().trim());
        if (req.countryCode() != null && !req.countryCode().isBlank()) {
            user.setCountryCode(req.countryCode().trim().toUpperCase());
        }
        if (req.avatar() != null && !req.avatar().isBlank()) user.setAvatar(req.avatar().trim());
        return UserMapper.toResponse(userRepository.save(user));
    }

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream().map(UserMapper::toResponse).toList();
    }

    @Transactional
    public UserResponse setVerified(UUID userId, boolean verified) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("User not found."));
        user.setVerified(verified);
        return UserMapper.toResponse(userRepository.save(user));
    }

    public List<DocumentResponse> getDocumentsForUser(UUID userId) {
        String userName = userRepository.findById(userId).map(User::getName).orElse("Unknown");
        return documentRepository.findByUserId(userId).stream()
            .map(d -> UserMapper.toDocumentResponse(d, userName))
            .toList();
    }

    @Transactional
    public DocumentResponse uploadDocument(UUID userId, DocumentRequest req) {
        String type = req.type().trim().toLowerCase();
        if (!List.of("licence", "rc", "insurance").contains(type)) {
            throw ApiException.badRequest("Document type must be licence, rc, or insurance.");
        }

        UserDocument doc = documentRepository.findByUserIdAndTypeIgnoreCase(userId, type)
            .orElseGet(UserDocument::new);
        doc.setUserId(userId);
        doc.setType(type);
        doc.setDocumentNumber(req.number().trim());
        doc.setExpiresAt(req.expiresAt());
        boolean isExpired = req.expiresAt() != null && req.expiresAt().isBefore(LocalDate.now());
        // Submission never auto-verifies a document; expired dates are flagged immediately.
        doc.setStatus(isExpired ? "expired" : "pending_verification");
        doc.setReason(isExpired ? "Document expiry date has passed. Please upload a valid document." : null);

        UserDocument saved = documentRepository.save(doc);
        String userName = userRepository.findById(userId).map(User::getName).orElse("Unknown");
        return UserMapper.toDocumentResponse(saved, userName);
    }

    public List<DocumentResponse> getAllDocuments() {
        Map<UUID, String> names = new java.util.HashMap<>();
        userRepository.findAll().forEach(u -> names.put(u.getId(), u.getName()));
        return documentRepository.findAll().stream()
            .map(d -> UserMapper.toDocumentResponse(d, names.getOrDefault(d.getUserId(), "Unknown")))
            .toList();
    }

    @Transactional
    public DocumentResponse reviewDocument(UUID docId, DocumentStatusRequest req) {
        String raw = req.status().trim().toLowerCase();
        String status = "pending".equals(raw) ? "pending_verification" : raw;
        if (!List.of("not_submitted", "pending_verification", "verified", "rejected", "expired").contains(status)) {
            throw ApiException.badRequest("Status must be not_submitted, pending_verification, verified, rejected, or expired.");
        }
        UserDocument doc = documentRepository.findById(docId)
            .orElseThrow(() -> ApiException.notFound("Document not found."));
        doc.setStatus(status);
        if ("rejected".equals(status) || "expired".equals(status)) {
            doc.setReason(req.reason() == null || req.reason().isBlank()
                ? ("expired".equals(status) ? "Document has expired." : "Not approved")
                : req.reason().trim());
        } else {
            doc.setReason(null);
        }
        UserDocument saved = documentRepository.save(doc);
        String userName = userRepository.findById(saved.getUserId()).map(User::getName).orElse("Unknown");
        return UserMapper.toDocumentResponse(saved, userName);
    }
}
