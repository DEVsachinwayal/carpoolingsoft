package com.yatrio.user.controller;

import com.yatrio.common.exception.ApiException;
import com.yatrio.common.security.AuthUser;
import com.yatrio.user.dto.UserDtos.*;
import com.yatrio.user.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/api/users/{id}")
    public UserResponse getById(@PathVariable UUID id) {
        return userService.getById(id);
    }

    @PutMapping("/api/users/me")
    public UserResponse updateMe(@Valid @RequestBody UpdateProfileRequest req) {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return userService.updateProfile(userId, req);
    }

    @GetMapping("/api/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserResponse> getAllUsers() {
        return userService.getAllUsers();
    }

    @PatchMapping("/api/admin/users/{id}/verify")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse verifyUser(@PathVariable UUID id, @RequestBody VerifyUserRequest req) {
        return userService.setVerified(id, req.verified());
    }

    @GetMapping("/api/documents/me")
    public List<DocumentResponse> myDocuments() {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return userService.getDocumentsForUser(userId);
    }

    @GetMapping("/api/documents/user/{userId}")
    public List<DocumentResponse> userDocuments(@PathVariable UUID userId) {
        return userService.getDocumentsForUser(userId);
    }

    @PostMapping("/api/documents")
    public DocumentResponse upload(@Valid @RequestBody DocumentRequest req) {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return userService.uploadDocument(userId, req);
    }

    @GetMapping("/api/admin/documents")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DocumentResponse> allDocuments() {
        return userService.getAllDocuments();
    }

    @PatchMapping("/api/admin/documents/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public DocumentResponse reviewDocument(@PathVariable UUID id, @Valid @RequestBody DocumentStatusRequest req) {
        return userService.reviewDocument(id, req);
    }
}
