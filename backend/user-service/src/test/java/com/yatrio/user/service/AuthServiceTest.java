package com.yatrio.user.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.yatrio.common.exception.ApiException;
import com.yatrio.common.security.JwtTokenService;
import com.yatrio.user.dto.UserDtos.*;
import com.yatrio.user.entity.User;
import com.yatrio.user.repository.PasswordResetTokenRepository;
import com.yatrio.user.repository.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    private PasswordEncoder passwordEncoder;
    private JwtTokenService jwtTokenService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtTokenService = new JwtTokenService("yatrio-unit-test-secret-key-at-least-32-chars", 3600000);
        authService = new AuthService(userRepository, tokenRepository, passwordEncoder, jwtTokenService);
    }

    @Test
    void registerCreatesUserAndReturnsValidJwt() {
        when(userRepository.existsByEmailIgnoreCase("asha@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });

        AuthResponse response = authService.register(
            new RegisterRequest("Asha Deshmukh", "asha@example.com", "+91 90000 11111", "secret123")
        );

        assertNotNull(response.token());
        assertEquals("asha@example.com", response.user().email());
        assertEquals("USER", response.user().role());
        assertFalse(response.user().verified());
        assertEquals(response.user().id().toString(), jwtTokenService.parse(response.token()).getSubject());
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("dup@example.com")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () ->
            authService.register(new RegisterRequest("Dup User", "dup@example.com", "", "secret123"))
        );
        assertEquals("CONFLICT", ex.getCode());
    }

    @Test
    void loginSucceedsWithValidPassword() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("meera@example.com");
        user.setName("Meera");
        user.setRole("USER");
        user.setPasswordHash(passwordEncoder.encode("correct123"));
        when(userRepository.findByEmailIgnoreCase("meera@example.com")).thenReturn(Optional.of(user));

        AuthResponse response = authService.login(new LoginRequest("meera@example.com", "correct123"));

        assertNotNull(response.token());
        assertEquals("Meera", response.user().name());
    }

    @Test
    void loginFailsWithWrongPassword() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("meera@example.com");
        user.setPasswordHash(passwordEncoder.encode("correct123"));
        when(userRepository.findByEmailIgnoreCase("meera@example.com")).thenReturn(Optional.of(user));

        ApiException ex = assertThrows(ApiException.class, () ->
            authService.login(new LoginRequest("meera@example.com", "wrong123"))
        );
        assertEquals("UNAUTHORIZED", ex.getCode());
    }

    @Test
    void changePasswordRejectsWrongOldPassword() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setPasswordHash(passwordEncoder.encode("oldPass123"));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        ApiException ex = assertThrows(ApiException.class, () ->
            authService.changePassword(userId, new ChangePasswordRequest("nope123", "newPass123"))
        );
        assertEquals("BAD_REQUEST", ex.getCode());
        verify(userRepository, never()).save(any());
    }
}
