package com.koda.kodadesk.notification.listener;

import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.koda.kodadesk.notification.dtos.NotificationRequest;
import com.koda.kodadesk.notification.dtos.TicketNotificationEvent;
import com.koda.kodadesk.notification.models.Notification;
import com.koda.kodadesk.notification.models.NotificationType;
import com.koda.kodadesk.notification.repositories.NotificationRepository;
import com.koda.kodadesk.notification.workers.NotificationWorker;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationListener {
    private final NotificationWorker notificationWorker;
    private final NotificationRepository notificationRepository;

    private NotificationRequest toRequest(TicketNotificationEvent event) {
        return new NotificationRequest(
                event.eventId(),
                "USER-" + event.recipientId(),
                event.type(),
                event.title(),
                event.message());
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void afterCommit(TicketNotificationEvent event) {
        log.info("COMMIT event={} ticketId={} type={} recipientId={}",
                event.eventId(),
                event.ticketId(),
                event.type(),
                event.recipientId()

        );

        var row = new Notification(
                event.recipientId(),
                event.ticketId(),
                event.type(),
                event.title(),
                event.message());

        notificationRepository.save(row);

        if (shouldSendExternal(event.type())) {
            try {
                notificationWorker.send(toRequest(event));

            } catch (TaskRejectedException e) {
                log.error("SUBMIT_REJECTED event={} ticketId={} type={}",
                        event.eventId(),
                        event.ticketId(),
                        event.type());
            }
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_ROLLBACK)
    public void afterRollback(TicketNotificationEvent event) {
        log.info("ROLLBACK event={} ticketId={} type={}",
                event.eventId(),
                event.ticketId(),
                event.type());
    }

    private boolean shouldSendExternal(NotificationType type) {
        return type == NotificationType.TICKET_ASSIGNED
                || type == NotificationType.TICKET_REASSIGNED
                || type == NotificationType.TICKET_RESOLVED;
    }

}
