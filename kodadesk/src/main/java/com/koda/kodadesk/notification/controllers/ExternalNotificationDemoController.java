package com.koda.kodadesk.notification.controllers;

import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.koda.kodadesk.notification.client.NotificationClient;
import com.koda.kodadesk.notification.dtos.NotificationRequest;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Profile("dev")
@RestController
@RequestMapping("/api/demo/notifications")
@RequiredArgsConstructor
public class ExternalNotificationDemoController {

    private final NotificationClient client;

    @PostMapping
    public ResponseEntity<Void> send(@Valid @RequestBody NotificationRequest body) {
        client.send(body);
        return ResponseEntity.accepted().build();
    }
}