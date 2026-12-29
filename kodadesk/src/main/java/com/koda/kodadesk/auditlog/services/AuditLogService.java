package com.koda.kodadesk.auditlog.services;

import java.time.Instant;
import java.util.Set;

import org.slf4j.MDC;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.koda.kodadesk.auditlog.config.AuditLogProperties;
import com.koda.kodadesk.auditlog.dtos.AuditLogResponse;
import com.koda.kodadesk.auditlog.exceptions.InvalidAuditLogRequestException;
import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.models.AuditLog;
import com.koda.kodadesk.auditlog.repositories.AuditLogRepository;
import com.koda.kodadesk.common.aspect.TrackExecutionTime;
import com.koda.kodadesk.common.filter.CorrelationIdFilter;
import com.koda.kodadesk.ticket.dtos.PageResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class AuditLogService {
    private final AuditLogRepository auditLogRepository;
    private final AuditLogProperties properties;
    private static final String CORRELATION_ID_KEY = CorrelationIdFilter.MDC_KEY;

    private static final Set<String> SORTABLE_FIELDS = Set.of(
            "id",
            "createdAt",
            "actorId",
            "action",
            "entityType");

    private Pageable createPageable(
            int page,
            int size,
            String sortBy,
            Sort.Direction direction) {
        if (page < 0) {
            throw new InvalidAuditLogRequestException("page must more than zero");
        }

        if (size < 1 || size > properties.maxPageSize()) {
            throw new InvalidAuditLogRequestException("page size must between 10 and " + properties.maxPageSize());
        }

        if (sortBy == null || !SORTABLE_FIELDS.contains(sortBy)) {
            throw new InvalidAuditLogRequestException("Unsupported sorting field");
        }

        if (direction == null) {
            throw new InvalidAuditLogRequestException("Sorting direction is required");
        }

        Sort sort = Sort.by(direction, sortBy);

        if (!"id".equals(sortBy)) {
            sort = sort.and(Sort.sort(AuditLog.class).by(AuditLog::getId));
        }

        return PageRequest.of(page, size, sort);
    }

    @TrackExecutionTime
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<AuditLogResponse> search(
            String keyword,
            Long actorId,
            AuditAction action,
            AuditEntityType entityType,
            String entityId,
            String correlationId,
            Instant from,
            Instant to,
            int page,
            int size,
            String sortBy,
            Sort.Direction direction) {
        if (actorId != null && actorId < 0) {
            throw new InvalidAuditLogRequestException("actor ID cannot be negative");
        }

        String normalizeKeyword = keyword == null ? "" : keyword.strip();

        if (normalizeKeyword.length() > 120) {
            throw new InvalidAuditLogRequestException("Search keyword must not exceed 120 characters");
        }

        Pageable pageable = createPageable(
                page,
                size,
                sortBy,
                direction);
        log.debug("Searching auditlog actorId={}, action={}, entityType={}, page={}, size ={}, sort={}",
                actorId, action, entityType, page, size, pageable.getSort());

        Page<AuditLog> result = auditLogRepository.searchAuditLogs(
                actorId,
                action,
                entityType,
                entityId,
                correlationId,
                from,
                to,
                normalizeKeyword,
                pageable);

        return PageResponse.from(result.map(AuditLogResponse::from));
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void record(
            Long actorId,
            AuditAction action,
            AuditEntityType entityType,
            String entityId) {

        String correlationId = MDC.get(CORRELATION_ID_KEY);
        auditLogRepository.save(new AuditLog(
                actorId,
                action,
                entityType,
                entityId,
                correlationId));
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordIndependently(
            Long actorId,
            AuditAction action,
            AuditEntityType entityType,
            String entityId) {

        String correlationId = MDC.get(CORRELATION_ID_KEY);

        auditLogRepository.save(new AuditLog(
                actorId,
                action,
                entityType,
                entityId,
                correlationId));
    }

}
