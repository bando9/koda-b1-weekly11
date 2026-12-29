package com.koda.kodadesk.report.repositories;

import java.time.Instant;
import java.util.Collection;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import com.koda.kodadesk.report.dtos.ApprovalReportRow;
import com.koda.kodadesk.report.dtos.TicketReportRow;
import com.koda.kodadesk.ticket.approval.models.ApprovalStatus;
import com.koda.kodadesk.ticket.enums.TicketPriority;
import com.koda.kodadesk.ticket.enums.TicketStatus;
import com.koda.kodadesk.ticket.models.Ticket;

/**
 * Read-only projection queries for reports. Scope is enforced in SQL:
 * when {@code allTeams} is false only rows whose support team is in
 * {@code teamIds} are returned.
 */
public interface ReportQueryRepository extends Repository<Ticket, Long> {

    String TICKET_REPORT_FROM_WHERE = """
            FROM Ticket t
            JOIN t.requester r
            JOIN t.category c
            JOIN t.supportTeam st
            LEFT JOIN t.assignee a
            WHERE (:allTeams = TRUE OR st.id IN :teamIds)
              AND (:status IS NULL OR t.status = :status)
              AND (:priority IS NULL OR t.priority = :priority)
              AND (:categoryId IS NULL OR c.id = :categoryId)
              AND (:supportTeamId IS NULL OR st.id = :supportTeamId)
              AND (:assigneeId IS NULL OR a.id = :assigneeId)
              AND (CAST(:from AS timestamp) IS NULL OR t.createdAt >= :from)
              AND (CAST(:to AS timestamp) IS NULL OR t.createdAt < :to)
            """;

    String TICKET_REPORT_SELECT = """
            SELECT new com.koda.kodadesk.report.dtos.TicketReportRow(
                t.id, t.ticketNumber, t.title, r.fullName, c.name, t.priority,
                st.name, a.fullName, t.status, t.createdAt, t.resolvedAt)
            """ + TICKET_REPORT_FROM_WHERE + " ORDER BY t.id ASC";

    String APPROVAL_REPORT_FROM_WHERE = """
            FROM TicketApproval ap
            JOIN Ticket t ON t.id = ap.ticketId
            JOIN t.requester r
            JOIN t.category c
            JOIN t.supportTeam st
            LEFT JOIN User d ON d.id = ap.decidedBy
            WHERE (:allTeams = TRUE OR st.id IN :teamIds)
              AND (:status IS NULL OR ap.status = :status)
              AND (:categoryId IS NULL OR c.id = :categoryId)
              AND (:supportTeamId IS NULL OR st.id = :supportTeamId)
              AND (CAST(:from AS timestamp) IS NULL OR ap.requestedAt >= :from)
              AND (CAST(:to AS timestamp) IS NULL OR ap.requestedAt < :to)
            """;

    String APPROVAL_REPORT_SELECT = """
            SELECT new com.koda.kodadesk.report.dtos.ApprovalReportRow(
                ap.id, t.id, t.ticketNumber, c.name, r.fullName, st.name,
                ap.status, d.fullName, ap.rejectionReason, ap.requestedAt, ap.decidedAt)
            """ + APPROVAL_REPORT_FROM_WHERE + " ORDER BY ap.id ASC";

    /** Batch fetch for CSV streaming: a Slice avoids a COUNT query per batch. */
    @Query(TICKET_REPORT_SELECT)
    Slice<TicketReportRow> sliceTicketReport(
            @Param("allTeams") boolean allTeams,
            @Param("teamIds") Collection<Long> teamIds,
            @Param("status") TicketStatus status,
            @Param("priority") TicketPriority priority,
            @Param("categoryId") Long categoryId,
            @Param("supportTeamId") Long supportTeamId,
            @Param("assigneeId") Long assigneeId,
            @Param("from") Instant from,
            @Param("to") Instant to,
            Pageable pageable);

    @Query(value = TICKET_REPORT_SELECT, countQuery = "SELECT COUNT(t) " + TICKET_REPORT_FROM_WHERE)
    Page<TicketReportRow> pageTicketReport(
            @Param("allTeams") boolean allTeams,
            @Param("teamIds") Collection<Long> teamIds,
            @Param("status") TicketStatus status,
            @Param("priority") TicketPriority priority,
            @Param("categoryId") Long categoryId,
            @Param("supportTeamId") Long supportTeamId,
            @Param("assigneeId") Long assigneeId,
            @Param("from") Instant from,
            @Param("to") Instant to,
            Pageable pageable);

    @Query(APPROVAL_REPORT_SELECT)
    Slice<ApprovalReportRow> sliceApprovalReport(
            @Param("allTeams") boolean allTeams,
            @Param("teamIds") Collection<Long> teamIds,
            @Param("status") ApprovalStatus status,
            @Param("categoryId") Long categoryId,
            @Param("supportTeamId") Long supportTeamId,
            @Param("from") Instant from,
            @Param("to") Instant to,
            Pageable pageable);

    @Query(value = APPROVAL_REPORT_SELECT, countQuery = "SELECT COUNT(ap) " + APPROVAL_REPORT_FROM_WHERE)
    Page<ApprovalReportRow> pageApprovalReport(
            @Param("allTeams") boolean allTeams,
            @Param("teamIds") Collection<Long> teamIds,
            @Param("status") ApprovalStatus status,
            @Param("categoryId") Long categoryId,
            @Param("supportTeamId") Long supportTeamId,
            @Param("from") Instant from,
            @Param("to") Instant to,
            Pageable pageable);
}
