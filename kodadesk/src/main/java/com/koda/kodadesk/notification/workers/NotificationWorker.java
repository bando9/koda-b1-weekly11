package com.koda.kodadesk.notification.workers;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import com.koda.kodadesk.notification.client.NotificationClient;
import com.koda.kodadesk.notification.dtos.NotificationRequest;
import com.koda.kodadesk.notification.exception.NotificationException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationWorker {

    private final NotificationClient client;

    @Async("notificationExecutor")
    public void send(NotificationRequest request) {
        String eventId = request.eventId();
        log.info("WORKER: start event={} type={} thread={}",
                eventId, request.type(), Thread.currentThread().getName());

        try {
            var response = client.send(request);
            String status = response != null ? response.status() : "ACCEPTED";
            log.info("WORKER: done event={} type={} status={}",
                    eventId, request.type(), status);
        } catch (NotificationException e) {
            log.error("WORKER: failed event={} type={} http={} reason={}",
                    eventId, request.type(), e.getStatus().value(), e.getMessage());
        } catch (RuntimeException e) {
            log.error("WORKER: failed event={} type={} errorType={}",
                    eventId, request.type(), e.getClass().getSimpleName());
        }
    }
}