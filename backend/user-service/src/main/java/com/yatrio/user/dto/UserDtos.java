package com.yatrio.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {}

    public record RegisterRequest(
        @NotBlank(message = "Name is required.") String name,
        @NotBlank(message = "Email is required.") @Email(message = "Enter a valid email.") String email,
        String phone,
        @NotBlank(message = "Password is required.") @Size(min = 6, message = "Password must be at least 6 characters.") String password
    ) {}

    public record LoginRequest(
        @NotBlank(message = "Email is required.") @Email String email,
        @NotBlank(message = "Password is required.") String password
    ) {}

    public record ForgotPasswordRequest(@NotBlank @Email String email) {}

    public record ResetPasswordRequest(
        @NotBlank String token,
        @NotBlank @Size(min = 6) String password
    ) {}

    public record ChangePasswordRequest(
        @NotBlank String oldPassword,
        @NotBlank @Size(min = 6) String newPassword
    ) {}

    public record UpdateProfileRequest(
        @NotBlank String name,
        String phone,
        String gender,
        String bio,
        String city,
        String countryCode,
        String avatar
    ) {}

    public record UserResponse(
        UUID id,
        String name,
        String email,
        String phone,
        String role,
        String gender,
        String bio,
        String city,
        String countryCode,
        String avatar,
        boolean verified,
        double rating,
        int trips,
        Instant createdAt
    ) {}

    public record AuthResponse(String token, UserResponse user) {}

    public record DocumentRequest(
        @NotBlank String type,
        @NotBlank String number,
        LocalDate expiresAt
    ) {}

    public record DocumentStatusRequest(
        @NotBlank String status,
        String reason
    ) {}

    public record DocumentResponse(
        UUID id,
        UUID userId,
        String userName,
        String type,
        String number,
        String status,
        LocalDate expiresAt,
        String reason,
        Instant updatedAt
    ) {}

    public record VerifyUserRequest(boolean verified) {}
}
