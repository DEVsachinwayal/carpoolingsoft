package com.yatrio.communication.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.UUID;

public final class CommunicationDtos {

    private CommunicationDtos() {}

    public record NotificationRequest(
        @NotNull UUID userId,
        @NotBlank String title,
        @NotBlank String body,
        String type,
        String emailTo
    ) {}

    public record NotificationResponse(
        UUID id,
        UUID userId,
        String title,
        String body,
        String type,
        boolean unread,
        Instant createdAt
    ) {}

    public record ChatMessageRequest(
        @NotNull UUID rideId,
        @NotNull UUID recipientId,
        String senderName,
        @NotBlank String content
    ) {}

    public record WebSocketChatPayload(
        @NotNull UUID rideId,
        @NotNull UUID senderId,
        @NotNull UUID recipientId,
        String senderName,
        @NotBlank String content
    ) {}

    public record ChatMessageResponse(
        UUID id,
        UUID rideId,
        UUID senderId,
        UUID recipientId,
        String senderName,
        String content,
        Instant createdAt
    ) {}

    public record ConversationSummary(
        UUID rideId,
        UUID otherUserId,
        String lastSenderName,
        String lastMessage,
        Instant lastMessageAt
    ) {}
}
