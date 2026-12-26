package com.koda.kodadesk.notification.services;

import java.time.Instant;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.koda.kodadesk.notification.dtos.NotificationItemResponse;
import com.koda.kodadesk.notification.dtos.UnreadCountResponse;
import com.koda.kodadesk.notification.models.Notification;
import com.koda.kodadesk.notification.repositories.NotificationRepository;
import com.koda.kodadesk.ticket.exceptions.AccessDeniedException;
import com.koda.kodadesk.ticket.exceptions.ResourceNotFoundException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notificationRepository;

    @Transactional(readOnly = true)
    public Page<NotificationItemResponse> getMyNotifications(
            Long userId,
            boolean unreadOnly,
            Pageable pageable) {
        var page = unreadOnly
                ? notificationRepository.findByUserIdAndIsReadOrderByCreatedAtDesc(userId, false, pageable)
                : notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);

        return page.map(NotificationItemResponse::from);
    }

    @Transactional(readOnly = true)
    public UnreadCountResponse getUnreadCount(Long userId) {
        var count = notificationRepository.countByUserIdAndIsReadFalse(userId);
        return new UnreadCountResponse(count);
    }

    @Transactional
    public NotificationItemResponse markAsRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with ID: " + notificationId));

        if (!notification.getUserId().equals(userId)) {
            throw new AccessDeniedException("you don't have access to this notification");
        }
        if (!notification.isRead()) {
            notification.markAsRead();
        }

        return NotificationItemResponse.from(notification);
    }

    @Transactional
    public int markAllRead(Long userId) {
        return notificationRepository.markAllAsReadByUserId(userId, Instant.now());
    }
}
