package com.koda.kodadesk.report.dtos;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;

import com.koda.kodadesk.ticket.enums.TicketPriority;
import com.koda.kodadesk.ticket.enums.TicketStatus;

public record TicketReportFilter(
        TicketStatus status,
        TicketPriority priority,
        Long categoryId,
        Long supportTeamId,
        Long assigneeId,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
}
