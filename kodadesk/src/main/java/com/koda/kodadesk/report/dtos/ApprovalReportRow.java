package com.koda.kodadesk.report.dtos;

import java.time.Instant;

import com.koda.kodadesk.ticket.approval.models.ApprovalStatus;

/**
 * Flat projection used by the approval report preview and CSV export.
 */
public record ApprovalReportRow(
        Long approvalId,
        Long ticketId,
        String ticketNumber,
        String category,
        String requester,
        String supportTeam,
        ApprovalStatus approvalStatus,
        String approver,
        String rejectionReason,
        Instant requestedAt,
        Instant decidedAt) {
}
