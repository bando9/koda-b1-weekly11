package com.koda.kodadesk.ticket.approval.models;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "ticket_approvals")
public class TicketApproval {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ticket_id", nullable = false, unique = true, updatable = false)
    private long ticketId;

    @Column(name = "requested_by", nullable = false, updatable = false)
    private long requestedBy;

    @Column(name = "decided_by")
    private Long decidedBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ApprovalStatus status;

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "requested_at", nullable = false, updatable = false)
    private Instant requestedAt;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Version
    @Column(nullable = false)
    private Long version;

    public TicketApproval(
            long ticketId,
            long requestedBy,
            Instant requestedAt) {
        this.ticketId = ticketId;
        this.requestedBy = requestedBy;
        this.requestedAt = requestedAt;
        this.status = ApprovalStatus.PENDING;
    }

    public boolean isPending() {
        return status == ApprovalStatus.PENDING;
    }

    public void approve(long supervisorId, Instant now) {
        if (!isPending()) {
            throw new IllegalStateException("Approval request is already decided");
        }
        if (requestedBy == supervisorId) {
            throw new IllegalStateException("Supervisor cannot decide their own ticket approval");
        }

        this.status = ApprovalStatus.APPROVED;
        this.decidedBy = supervisorId;
        this.decidedAt = now;
    }

    public void reject(long supervisorId, Instant now, String reason) {
        if (!isPending()) {
            throw new IllegalStateException("Approval request is already decided");
        }
        if (requestedBy == supervisorId) {
            throw new IllegalStateException("Supervisor cannot decide their own ticket approval");
        }

        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException("rejection reason is required");
        }

        this.status = ApprovalStatus.REJECTED;
        this.decidedBy = supervisorId;
        this.decidedAt = now;
        this.rejectionReason = reason.strip();
    }
}