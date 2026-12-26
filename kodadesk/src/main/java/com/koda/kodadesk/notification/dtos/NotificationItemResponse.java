package com.koda.kodadesk.notification.dtos;

import java.time.Instant;

import com.koda.kodadesk.notification.models.Notification;
import com.koda.kodadesk.notification.models.NotificationType;

public record NotificationItemResponse(
        Long id,
        Long ticketId,
        NotificationType type,
        String title,
        String message,
        boolean isRead,
        Instant readAt, Instant createdAt) {
    public static NotificationItemResponse from(Notification notif) {
        return new NotificationItemResponse(
                notif.getId(),
                notif.getTicketId(),
                notif.getType(),
                notif.getTitle(),
                notif.getMessage(),
                notif.isRead(),
                notif.getReadAt(),
                notif.getCreatedAt());
    }

}
