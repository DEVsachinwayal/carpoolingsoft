package com.yatrio.communication.controller;

import com.yatrio.common.exception.ApiException;
import com.yatrio.common.security.AuthUser;
import com.yatrio.communication.dto.CommunicationDtos.*;
import com.yatrio.communication.service.CommunicationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.web.bind.annotation.*;

@RestController
public class CommunicationController {

    private final CommunicationService communicationService;

    public CommunicationController(CommunicationService communicationService) {
        this.communicationService = communicationService;
    }

    @GetMapping("/api/notifications/me")
    public List<NotificationResponse> myNotifications() {
        return communicationService.getMyNotifications(requireUser());
    }

    @PostMapping("/api/notifications")
    @ResponseStatus(HttpStatus.CREATED)
    public NotificationResponse createNotification(@Valid @RequestBody NotificationRequest req) {
        return communicationService.createNotification(req);
    }

    @PatchMapping("/api/notifications/{id}/read")
    public NotificationResponse markRead(@PathVariable UUID id) {
        return communicationService.markRead(requireUser(), id);
    }

    @PostMapping("/api/notifications/mark-all-read")
    public Map<String, Boolean> markAllRead() {
        communicationService.markAllRead(requireUser());
        return Map.of("ok", true);
    }

    @GetMapping("/api/messages/ride/{rideId}")
    public List<ChatMessageResponse> messagesForRide(@PathVariable UUID rideId) {
        return communicationService.getMessagesForRide(requireUser(), rideId);
    }

    @GetMapping("/api/messages/conversations")
    public List<ConversationSummary> conversations() {
        return communicationService.getConversations(requireUser());
    }

    @PostMapping("/api/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatMessageResponse sendMessage(@Valid @RequestBody ChatMessageRequest req) {
        return communicationService.sendMessage(requireUser(), req);
    }

    @MessageMapping("/chat.send")
    public void handleWebSocketChat(@Valid WebSocketChatPayload payload) {
        communicationService.sendWebSocketMessage(payload);
    }

    private UUID requireUser() {
        UUID userId = AuthUser.currentUserId();
        if (userId == null) throw ApiException.unauthorized("Authentication required.");
        return userId;
    }
}
