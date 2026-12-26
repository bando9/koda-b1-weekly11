package com.koda.kodadesk.notification.client;

import java.io.IOException;
import java.net.SocketTimeoutException;
import java.net.http.HttpTimeoutException;

import org.springframework.http.HttpRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.ClientHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.koda.kodadesk.notification.dtos.NotificationRequest;
import com.koda.kodadesk.notification.dtos.NotificationResponse;
import com.koda.kodadesk.notification.exception.NotificationException;

import io.github.resilience4j.retry.Retry;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class NotificationClient {
    private final RestClient notifClient;
    private final Retry notifRetry;

    private void reject(
            HttpRequest req,
            ClientHttpResponse res) throws IOException {
        throw switch (res.getStatusCode().value()) {
            case 400 -> new NotificationException(HttpStatus.BAD_REQUEST, "Notification request denied");
            case 401, 403 ->
                new NotificationException(HttpStatus.BAD_GATEWAY, "Authentication to the notification service failed");
            case 404 -> new NotificationException(HttpStatus.NOT_FOUND, "Notification not found");
            case 409 ->
                new NotificationException(HttpStatus.CONFLICT, "eventId is already in use for different content");
            case 500, 502, 503 ->
                new NotificationException(HttpStatus.SERVICE_UNAVAILABLE, "Notification service is not yet available");
            default -> new NotificationException(HttpStatus.BAD_GATEWAY,
                    "provider response doesn't allign with the contract.");
        };
    }

    private NotificationException translate(RestClientException e) {
        var cause = e.getMostSpecificCause();
        if (cause instanceof HttpTimeoutException || cause instanceof SocketTimeoutException) {
            return new NotificationException(HttpStatus.GATEWAY_TIMEOUT, "Notification service timeout");
        }

        return new NotificationException(HttpStatus.BAD_GATEWAY, "Failed to access or read the provider response");
    }

    public NotificationResponse send(NotificationRequest body) {
        try {
            return notifRetry.executeSupplier(() -> notifClient.post()
                    .uri("/notifications")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Idempotency-Key", body.eventId())
                    .body(body)
                    .retrieve()
                    .onStatus(s -> s.value() >= 400, this::reject)
                    .body(NotificationResponse.class));
        } catch (RestClientException e) {
            throw translate(e);
        }
    }
}
