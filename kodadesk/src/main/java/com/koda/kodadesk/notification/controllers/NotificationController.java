package com.koda.kodadesk.notification.controllers;

import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.koda.kodadesk.auth.security.CurrentUserProvider;
import com.koda.kodadesk.notification.dtos.NotificationItemResponse;
import com.koda.kodadesk.notification.dtos.UnreadCountResponse;
import com.koda.kodadesk.notification.services.NotificationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notification API Management", description = "show and toggle notifications")
public class NotificationController {
    private final NotificationService service;
    private final CurrentUserProvider currentUserProvider;

    @GetMapping
    @Operation(summary = "get my notifications")
    public ResponseEntity<Page<NotificationItemResponse>> getMyNotifications(
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @PageableDefault(size = 20) Pageable pageable) {
        var user = currentUserProvider.getCurrentUser();
        return ResponseEntity.ok(service.getMyNotifications(user.getId(), unreadOnly, pageable));
    }

    @GetMapping("/unread-count")
    @Operation(summary = "Unread count notifications")
    public ResponseEntity<UnreadCountResponse> getUnreadCount() {
        var user = currentUserProvider.getCurrentUser();
        return ResponseEntity.ok(service.getUnreadCount(user.getId()));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationItemResponse> markAsRead(@PathVariable Long id) {
        var user = currentUserProvider.getCurrentUser();
        return ResponseEntity.ok(service.markAsRead(user.getId(), id));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Integer>> markAllAsRead() {
        var user = currentUserProvider.getCurrentUser();
        int updated = service.markAllRead(user.getId());
        return ResponseEntity.ok(Map.of("updatedCount", updated));
    }
}
