package com.koda.kodadesk.auditlog.dtos;

import java.time.Instant;

import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.models.AuditLog;

public record AuditLogResponse(
        Long id,
        Long actorId,
        AuditAction action,
        AuditEntityType entityType,
        String entityId,
        String correlationId,
        Instant createdAt) {

    public static AuditLogResponse from(AuditLog log) {
        return new AuditLogResponse(
                log.getId(),
                log.getActorId(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getCorrelationId(),
                log.getCreatedAt());
    }
}
