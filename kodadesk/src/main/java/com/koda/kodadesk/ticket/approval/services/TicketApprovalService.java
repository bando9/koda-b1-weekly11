package com.koda.kodadesk.ticket.approval.services;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.services.AuditLogService;
import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.auth.security.CurrentUserProvider;
import com.koda.kodadesk.notification.dtos.TicketNotificationEvent;
import com.koda.kodadesk.notification.models.NotificationType;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;
import com.koda.kodadesk.supportteammember.repositories.SupportTeamMemberRepository;
import com.koda.kodadesk.ticket.approval.dtos.RejectApprovalRequest;
import com.koda.kodadesk.ticket.approval.dtos.TicketApprovalResponse;
import com.koda.kodadesk.ticket.approval.models.TicketApproval;
import com.koda.kodadesk.ticket.approval.repositories.TicketApprovalRepository;
import com.koda.kodadesk.ticket.exceptions.AccessDeniedException;
import com.koda.kodadesk.ticket.exceptions.ConflictException;
import com.koda.kodadesk.ticket.exceptions.ResourceNotFoundException;
import com.koda.kodadesk.ticket.histories.services.TicketHistoryService;
import com.koda.kodadesk.ticket.models.Ticket;
import com.koda.kodadesk.ticket.repositories.TicketRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TicketApprovalService {
    private final TicketApprovalRepository approvalRepository;
    private final TicketRepository ticketRepository;
    private final SupportTeamMemberRepository supportTeamMemberRepository;
    private final TicketHistoryService historyService;
    private final AuditLogService auditLogService;
    private final CurrentUserProvider currentUserProvider;
    private final ApplicationEventPublisher publisher;

    private Ticket lockTicket(long ticketId) {
        return ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with id: " + ticketId));
    }

    private TicketApproval requirePending(long ticketId) {
        var approval = approvalRepository.findByTicketIdForUpdate(ticketId)
                .orElseThrow(
                        () -> new ResourceNotFoundException("Approval request not found for ticket id: " + ticketId));

        if (!approval.isPending()) {
            throw new ConflictException("Approval request already has a final status: " + approval.getStatus());
        }

        return approval;
    }

    private void requireDifferentActor(TicketApproval approval, long supervisorId) {
        if (approval.getRequestedBy() == supervisorId) {
            throw new AccessDeniedException("cannot decide your own ticket approval");
        }
    }

    private void requireTeamScope(Ticket ticket, User supervisor) {
        if (supervisor.hasRole(RoleCode.ADMIN)) {
            return;
        }

        boolean isTeamSupervisor = supportTeamMemberRepository
                .existsBySupportTeamIdAndUserIdAndMemberRoleAndIsActiveTrue(
                        ticket.getSupportTeam().getId(),
                        supervisor.getId(),
                        TeamMemberRole.SUPERVISOR);

        if (!isTeamSupervisor) {
            throw new AccessDeniedException(
                    "Your account does not belong to super visor support team: " + ticket.getSupportTeam().getCode());
        }
    }

    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public TicketApprovalResponse approve(long ticketId) {
        var supervisor = currentUserProvider.getCurrentUser();
        var ticket = lockTicket(ticketId);
        requireTeamScope(ticket, supervisor);

        var approval = requirePending(ticketId);
        requireDifferentActor(approval, supervisor.getId());

        var oldStatus = approval.getStatus();
        Instant now = Instant.now().truncatedTo(ChronoUnit.MILLIS);

        approval.approve(supervisor.getId(), now);

        historyService.recordHistory(
                ticket,
                supervisor,
                "APPROVAL_APPROVED",
                Map.of("approvalStatus", oldStatus.name()),
                Map.of("approvalStatus", approval.getStatus().name()),
                "Ticket approval approved by " + supervisor.getFullName());

        auditLogService.record(
                supervisor.getId(),
                AuditAction.APPROVAL_APPROVED,
                AuditEntityType.TICKET_APPROVAL,
                String.valueOf(approval.getId()));

        publishDecision(
                ticket,
                NotificationType.APPROVAL_APPROVED,
                "Ticket Approved",
                "your ticket " + ticket.getTicketNumber() + " has been approved");

        return TicketApprovalResponse.from(approval, ticket);
    }

    private void publishDecision(Ticket ticket, NotificationType type, String title, String message) {
        String eventId = "EVT-" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .toUpperCase(Locale.ROOT);

        var event = new TicketNotificationEvent(
                eventId,
                ticket.getRequester().getId(),
                ticket.getId(),
                type,
                title,
                message);

        publisher.publishEvent(event);
    }

    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public TicketApprovalResponse reject(long ticketId, RejectApprovalRequest request) {
        User supervisor = currentUserProvider.getCurrentUser();
        var ticket = lockTicket(ticketId);
        requireTeamScope(ticket, supervisor);

        var approval = requirePending(ticketId);
        requireDifferentActor(approval, supervisor.getId());

        var oldStatus = approval.getStatus();
        String reason = request.reason().strip();
        Instant now = Instant.now().truncatedTo(ChronoUnit.MILLIS);

        approval.reject(supervisor.getId(), now, reason);

        historyService.recordHistory(
                ticket,
                supervisor,
                "APPROVAL_REJECTED",
                Map.of("approvalStatus", oldStatus.name()),
                Map.of(
                        "approvalStatus", approval.getStatus().name(),
                        "rejectionReason", reason),
                "Ticket approval rejected: " + reason);

        auditLogService.record(
                supervisor.getId(),
                AuditAction.APPROVAL_REJECTED,
                AuditEntityType.TICKET_APPROVAL,
                String.valueOf(approval.getId()));

        publishDecision(
                ticket,
                NotificationType.APPROVAL_REJECTED,
                "Ticket Approval Rejected",
                "Your ticket " + ticket.getTicketNumber() + " was rejected. Reason: " + reason);

        return TicketApprovalResponse.from(approval, ticket);
    }

    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public TicketApprovalResponse findByTicketId(long ticketId) {
        var ticket = lockTicket(ticketId);
        var approval = approvalRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Approval request not found for ticket id: " + ticketId));
        return TicketApprovalResponse.from(approval, ticket);
    }

}
