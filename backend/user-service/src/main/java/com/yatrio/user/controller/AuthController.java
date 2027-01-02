package com.yatrio.user.controller;

import com.yatrio.common.exception.ApiException;
import com.yatrio.common.security.AuthUser;
import com.yatrio.user.dto.UserDtos.*;
import com.yatrio.user.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return authService.register(req);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @PostMapping("/logout")
    public Map<String, Boolean> logout() {
        return Map.of("ok", true);
    }

    @GetMapping("/me")
    public UserResponse me() {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return authService.getCurrentUser(userId);
    }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        return authService.forgotPassword(req);
    }

    @PostMapping("/reset-password")
    public Map<String, Boolean> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        return authService.resetPassword(req);
    }

    @PostMapping("/change-password")
    public Map<String, Boolean> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return authService.changePassword(userId, req);
    }
}
