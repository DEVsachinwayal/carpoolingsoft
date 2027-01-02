package com.yatrio.communication.service;

import com.yatrio.common.exception.ApiException;
import com.yatrio.communication.dto.CommunicationDtos.*;
import com.yatrio.communication.entity.ChatMessage;
import com.yatrio.communication.entity.Notification;
import com.yatrio.communication.repository.ChatMessageRepository;
import com.yatrio.communication.repository.NotificationRepository;
import java.util.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommunicationService {

    private final NotificationRepository notificationRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final EmailService emailService;

    public CommunicationService(
        NotificationRepository notificationRepository,
        ChatMessageRepository chatMessageRepository,
        SimpMessagingTemplate messagingTemplate,
        EmailService emailService
    ) {
        this.notificationRepository = notificationRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.messagingTemplate = messagingTemplate;
        this.emailService = emailService;
    }

    // ---- Notifications ----
    public List<NotificationResponse> getMyNotifications(UUID userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
            .map(this::toNotificationDto)
            .toList();
    }

    @Transactional
    public NotificationResponse createNotification(NotificationRequest req) {
        Notification n = new Notification();
        n.setUserId(req.userId());
        n.setTitle(req.title().trim());
        n.setBody(req.body().trim());
        n.setType(req.type() == null || req.type().isBlank() ? "SYSTEM" : req.type().trim().toUpperCase());
        n.setUnread(true);
        Notification saved = notificationRepository.save(n);
        NotificationResponse dto = toNotificationDto(saved);

        messagingTemplate.convertAndSend("/topic/notifications/" + req.userId(), dto);
        if (req.emailTo() != null && !req.emailTo().isBlank()) {
            emailService.sendNotificationEmail(req.emailTo(), req.title().trim(), req.body().trim());
        }
        return dto;
    }

    @Transactional
    public NotificationResponse markRead(UUID userId, UUID notificationId) {
        Notification n = notificationRepository.findById(notificationId)
            .orElseThrow(() -> ApiException.notFound("Notification not found."));
        if (!n.getUserId().equals(userId)) {
            throw ApiException.forbidden("You can only update your own notifications.");
        }
        n.setUnread(false);
        return toNotificationDto(notificationRepository.save(n));
    }

    @Transactional
    public void markAllRead(UUID userId) {
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        for (Notification n : list) {
            if (n.isUnread()) {
                n.setUnread(false);
            }
        }
        notificationRepository.saveAll(list);
    }

    // ---- Messages ----
    public List<ChatMessageResponse> getMessagesForRide(UUID userId, UUID rideId) {
        return chatMessageRepository.findByRideIdOrderByCreatedAtAsc(rideId).stream()
            .filter(m -> m.getSenderId().equals(userId) || m.getRecipientId().equals(userId))
            .map(this::toMessageDto)
            .toList();
    }

    public List<ConversationSummary> getConversations(UUID userId) {
        List<ChatMessage> recent = chatMessageRepository.findRecentForUser(userId);
        Map<String, ConversationSummary> grouped = new LinkedHashMap<>();
        for (ChatMessage m : recent) {
            UUID otherId = m.getSenderId().equals(userId) ? m.getRecipientId() : m.getSenderId();
            String key = m.getRideId() + ":" + otherId;
            grouped.putIfAbsent(key, new ConversationSummary(
                m.getRideId(), otherId, m.getSenderName(), m.getContent(), m.getCreatedAt()
            ));
        }
        return new ArrayList<>(grouped.values());
    }

    @Transactional
    public ChatMessageResponse sendMessage(UUID senderId, ChatMessageRequest req) {
        if (senderId.equals(req.recipientId())) {
            throw ApiException.badRequest("You cannot send a message to yourself.");
        }
        return persistAndBroadcast(
            req.rideId(), senderId, req.recipientId(),
            req.senderName() == null || req.senderName().isBlank() ? "YATRIO Member" : req.senderName().trim(),
            req.content().trim()
        );
    }

    @Transactional
    public ChatMessageResponse sendWebSocketMessage(WebSocketChatPayload payload) {
        return persistAndBroadcast(
            payload.rideId(),
            payload.senderId(),
            payload.recipientId(),
            payload.senderName() == null || payload.senderName().isBlank() ? "YATRIO Member" : payload.senderName().trim(),
            payload.content().trim()
        );
    }

    private ChatMessageResponse persistAndBroadcast(
        UUID rideId, UUID senderId, UUID recipientId, String senderName, String content
    ) {
        ChatMessage m = new ChatMessage();
        m.setRideId(rideId);
        m.setSenderId(senderId);
        m.setRecipientId(recipientId);
        m.setSenderName(senderName);
        m.setContent(content);
        ChatMessage saved = chatMessageRepository.save(m);
        ChatMessageResponse dto = toMessageDto(saved);

        messagingTemplate.convertAndSend("/topic/rides/" + rideId, dto);
        return dto;
    }

    private NotificationResponse toNotificationDto(Notification n) {
        return new NotificationResponse(
            n.getId(), n.getUserId(), n.getTitle(), n.getBody(), n.getType(), n.isUnread(), n.getCreatedAt()
        );
    }

    private ChatMessageResponse toMessageDto(ChatMessage m) {
        return new ChatMessageResponse(
            m.getId(), m.getRideId(), m.getSenderId(), m.getRecipientId(),
            m.getSenderName(), m.getContent(), m.getCreatedAt()
        );
    }
}
