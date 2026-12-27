package com.koda.kodadesk.auditlog.controllers;

import java.time.Instant;

import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.koda.kodadesk.auditlog.dtos.AuditLogResponse;
import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.services.AuditLogService;
import com.koda.kodadesk.ticket.dtos.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Tag(name = "Audit Logs", description = "audit log searching, filtering, sorting and pagination (ADMIN ONLY)")
@RequestMapping("/api/audit-logs")
public class AuditLogController {
    private final AuditLogService auditLogService;

    @GetMapping
    @Operation(summary = "Search audit logs with filter and sort")
    public PageResponse<AuditLogResponse> search(
            @RequestParam(name = "keyword", defaultValue = "") @Size(max = 120) String keyword,
            @RequestParam(name = "actorId", required = false) Long actorId,
            @RequestParam(name = "action", required = false) AuditAction action,
            @RequestParam(name = "entityType", required = false) AuditEntityType entityType,
            @RequestParam(name = "entityId", required = false) String entityId,
            @RequestParam(name = "correlationId", required = false) String correlationId,
            @RequestParam(name = "from", required = false) Instant from,
            @RequestParam(name = "to", required = false) Instant to,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "10") @Min(10) @Max(100) int size,
            @RequestParam(name = "sortBy", defaultValue = "createdAt") String sortBy,
            @RequestParam(name = "direction", defaultValue = "DESC") Sort.Direction direction) {
        return auditLogService.search(
                keyword,
                actorId,
                action,
                entityType,
                entityId,
                correlationId,
                from,
                to,
                page,
                size,
                sortBy,
                direction);
    }
}
