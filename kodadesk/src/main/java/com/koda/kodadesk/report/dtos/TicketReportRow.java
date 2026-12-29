package com.koda.kodadesk.report.dtos;

import java.time.Instant;

import com.koda.kodadesk.ticket.enums.TicketPriority;
import com.koda.kodadesk.ticket.enums.TicketStatus;

/**
 * Flat projection used by the ticket report preview and CSV export.
 * Selected directly via JPQL constructor expression, so no entity graph is loaded.
 */
public record TicketReportRow(
        Long ticketId,
        String ticketNumber,
        String title,
        String requester,
        String category,
        TicketPriority priority,
        String supportTeam,
        String assignee,
        TicketStatus status,
        Instant createdAt,
        Instant resolvedAt) {
}
