package com.koda.kodadesk.auditlog.repositories;

import java.time.Instant;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.models.AuditLog;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query(value = """
            SELECT a
            FROM AuditLog a
            WHERE (:actorId IS NULL OR a.actorId = :actorId)
              AND (:action IS NULL OR a.action = :action)
              AND (:entityType IS NULL OR a.entityType = :entityType)
              AND (:entityId IS NULL OR a.entityId = :entityId)
              AND (:correlationId IS NULL OR a.correlationId = :correlationId)
              AND (:from IS NULL OR a.createdAt >= :from)
              AND (:to IS NULL OR a.createdAt <= :to)
              AND (:keyword = ''
                  OR LOCATE(LOWER(:keyword), LOWER(CAST(a.action AS string))) > 0
                  OR LOCATE(LOWER(:keyword), LOWER(CAST(a.entityType AS string))) > 0
                  OR LOCATE(LOWER(:keyword), LOWER(COALESCE(a.entityId, ''))) > 0
                  OR LOCATE(LOWER(:keyword), LOWER(COALESCE(a.correlationId, ''))) > 0
              )
            """, countQuery = """
            SELECT COUNT(a)
            FROM AuditLog a
            WHERE (:actorId IS NULL OR a.actorId = :actorId)
              AND (:action IS NULL OR a.action = :action)
              AND (:entityType IS NULL OR a.entityType = :entityType)
              AND (:entityId IS NULL OR a.entityId = :entityId)
              AND (:correlationId IS NULL OR a.correlationId = :correlationId)
              AND (:from IS NULL OR a.createdAt >= :from)
              AND (:to IS NULL OR a.createdAt <= :to)
              AND (:keyword = ''
                  OR LOCATE(LOWER(:keyword), LOWER(CAST(a.action AS string))) > 0
                  OR LOCATE(LOWER(:keyword), LOWER(CAST(a.entityType AS string))) > 0
                  OR LOCATE(LOWER(:keyword), LOWER(COALESCE(a.entityId, ''))) > 0
                  OR LOCATE(LOWER(:keyword), LOWER(COALESCE(a.correlationId, ''))) > 0
              )
            """)
    Page<AuditLog> searchAuditLogs(
            @Param("actorId") Long actorId,
            @Param("action") AuditAction action,
            @Param("entityType") AuditEntityType entityType,
            @Param("entityId") String entityId,
            @Param("correlationId") String correlationId,
            @Param("from") Instant from,
            @Param("to") Instant to,
            @Param("keyword") String keyword,
            Pageable pageable

    );
}
