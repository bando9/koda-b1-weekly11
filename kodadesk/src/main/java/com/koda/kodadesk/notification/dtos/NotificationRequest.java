package com.koda.kodadesk.notification.dtos;

import com.koda.kodadesk.notification.models.NotificationType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record NotificationRequest(
                @NotBlank @Pattern(regexp = "EVT-[A-Z0-9]{1,48}") String eventId,
                @NotBlank String recipientRef,
                NotificationType type,
                String title,
                String message) {

}
