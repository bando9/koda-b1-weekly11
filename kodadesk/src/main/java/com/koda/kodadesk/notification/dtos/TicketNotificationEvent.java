package com.koda.kodadesk.notification.dtos;

import com.koda.kodadesk.notification.models.NotificationType;

public record TicketNotificationEvent(
        String eventId,
        Long recipientId,
        Long ticketId,
        NotificationType type,
        String title,
        String message) {

}
