package com.yatrio.user.service;

import com.yatrio.common.exception.ApiException;
import com.yatrio.common.security.JwtTokenService;
import com.yatrio.user.dto.UserDtos.*;
import com.yatrio.user.entity.PasswordResetToken;
import com.yatrio.user.entity.User;
import com.yatrio.user.mapper.UserMapper;
import com.yatrio.user.repository.PasswordResetTokenRepository;
import com.yatrio.user.repository.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;

    public AuthService(
        UserRepository userRepository,
        PasswordResetTokenRepository tokenRepository,
        PasswordEncoder passwordEncoder,
        JwtTokenService jwtTokenService
    ) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPhone(req.phone() == null ? "" : req.phone().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole("USER");
        user.setVerified(false);
        user.setAvatar("https://i.pravatar.cc/150?u=" + email);

        User saved = userRepository.save(user);
        String token = jwtTokenService.generateToken(saved.getId(), saved.getEmail(), saved.getRole());
        return new AuthResponse(token, UserMapper.toResponse(saved));
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
            .orElseThrow(() -> ApiException.unauthorized("Wrong email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Wrong email or password.");
        }

        String token = jwtTokenService.generateToken(user.getId(), user.getEmail(), user.getRole());
        return new AuthResponse(token, UserMapper.toResponse(user));
    }

    public UserResponse getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("User not found."));
        return UserMapper.toResponse(user);
    }

    @Transactional
    public Map<String, Object> forgotPassword(ForgotPasswordRequest req) {
        // Do not reveal whether the email exists.
        userRepository.findByEmailIgnoreCase(req.email().trim()).ifPresent(user -> {
            PasswordResetToken reset = new PasswordResetToken();
            reset.setUserId(user.getId());
            reset.setToken(UUID.randomUUID().toString());
            reset.setExpiresAt(Instant.now().plus(30, ChronoUnit.MINUTES));
            tokenRepository.save(reset);
        });
        return Map.of("ok", true, "message", "If that email exists, a reset link has been created.");
    }

    @Transactional
    public Map<String, Boolean> resetPassword(ResetPasswordRequest req) {
        PasswordResetToken reset = tokenRepository.findByToken(req.token())
            .orElseThrow(() -> ApiException.badRequest("Invalid reset token."));
        if (reset.isUsed() || reset.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("Reset token has expired or already been used.");
        }

        User user = userRepository.findById(reset.getUserId())
            .orElseThrow(() -> ApiException.notFound("User not found."));
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        reset.setUsed(true);
        userRepository.save(user);
        tokenRepository.save(reset);
        return Map.of("ok", true);
    }

    @Transactional
    public Map<String, Boolean> changePassword(UUID userId, ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("User not found."));
        if (!passwordEncoder.matches(req.oldPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Current password is wrong.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        return Map.of("ok", true);
    }
}
