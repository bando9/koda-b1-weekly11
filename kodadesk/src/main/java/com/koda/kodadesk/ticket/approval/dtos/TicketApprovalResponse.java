package com.koda.kodadesk.ticket.approval.dtos;

import java.time.Instant;

import com.koda.kodadesk.ticket.approval.models.ApprovalStatus;
import com.koda.kodadesk.ticket.approval.models.TicketApproval;
import com.koda.kodadesk.ticket.enums.TicketStatus;
import com.koda.kodadesk.ticket.models.Ticket;

public record TicketApprovalResponse(
        Long id,
        long ticketId,
        long requestedBy,
        Instant requestedAt,
        ApprovalStatus status,
        Long decidedBy,
        Instant decidedAt,
        String rejectionReason,
        TicketStatus ticketStatus) {
    public static TicketApprovalResponse from(TicketApproval approval, Ticket ticket) {
        return new TicketApprovalResponse(
                approval.getId(),
                approval.getTicketId(),
                approval.getRequestedBy(),
                approval.getRequestedAt(),
                approval.getStatus(),
                approval.getDecidedBy(),
                approval.getDecidedAt(),
                approval.getRejectionReason(),
                ticket.getStatus());
    }
}
