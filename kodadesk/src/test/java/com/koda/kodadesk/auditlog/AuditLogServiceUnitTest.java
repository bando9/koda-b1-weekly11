package com.koda.kodadesk.auditlog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.slf4j.MDC;

import com.koda.kodadesk.auditlog.config.AuditLogProperties;
import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.models.AuditLog;
import com.koda.kodadesk.auditlog.repositories.AuditLogRepository;
import com.koda.kodadesk.auditlog.services.AuditLogService;
import com.koda.kodadesk.common.filter.CorrelationIdFilter;

@ExtendWith(MockitoExtension.class)
class AuditLogServiceUnitTest {

    @Mock
    private AuditLogRepository repository;
    @Mock
    private AuditLogProperties properties;

    @InjectMocks
    private AuditLogService service;

    @AfterEach
    void clearMdc() {
        MDC.clear();
    }

    @Test
    void record_shouldPersistActorActionEntityAndCorrelationIdFromMdc() {
        MDC.put(CorrelationIdFilter.MDC_KEY, "corr-123");

        service.record(42L, AuditAction.APPROVAL_APPROVED, AuditEntityType.TICKET_APPROVAL, "9");

        ArgumentCaptor<AuditLog> saved = ArgumentCaptor.forClass(AuditLog.class);
        verify(repository).save(saved.capture());
        AuditLog log = saved.getValue();
        assertThat(log.getActorId()).isEqualTo(42L);
        assertThat(log.getAction()).isEqualTo(AuditAction.APPROVAL_APPROVED);
        assertThat(log.getEntityType()).isEqualTo(AuditEntityType.TICKET_APPROVAL);
        assertThat(log.getEntityId()).isEqualTo("9");
        assertThat(log.getCorrelationId()).isEqualTo("corr-123");
        assertThat(log.getCreatedAt()).isNotNull();
    }

    @Test
    void recordIndependently_shouldAlsoCarryCorrelationId() {
        MDC.put(CorrelationIdFilter.MDC_KEY, "corr-456");

        service.recordIndependently(7L, AuditAction.REPORT_EXPORT_REQUESTED, AuditEntityType.REPORT, "TICKET_REPORT");

        ArgumentCaptor<AuditLog> saved = ArgumentCaptor.forClass(AuditLog.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getCorrelationId()).isEqualTo("corr-456");
        assertThat(saved.getValue().getAction()).isEqualTo(AuditAction.REPORT_EXPORT_REQUESTED);
    }
}
