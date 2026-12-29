package com.koda.kodadesk.ticket.approval;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.services.AuditLogService;
import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.auth.security.CurrentUserProvider;
import com.koda.kodadesk.notification.dtos.TicketNotificationEvent;
import com.koda.kodadesk.notification.models.NotificationType;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;
import com.koda.kodadesk.supportteammember.repositories.SupportTeamMemberRepository;
import com.koda.kodadesk.ticket.approval.dtos.RejectApprovalRequest;
import com.koda.kodadesk.ticket.approval.models.ApprovalStatus;
import com.koda.kodadesk.ticket.approval.models.TicketApproval;
import com.koda.kodadesk.ticket.approval.repositories.TicketApprovalRepository;
import com.koda.kodadesk.ticket.approval.services.TicketApprovalService;
import com.koda.kodadesk.ticket.exceptions.AccessDeniedException;
import com.koda.kodadesk.ticket.exceptions.ConflictException;
import com.koda.kodadesk.ticket.histories.services.TicketHistoryService;
import com.koda.kodadesk.ticket.models.Ticket;
import com.koda.kodadesk.ticket.repositories.TicketRepository;

@ExtendWith(MockitoExtension.class)
class TicketApprovalServiceUnitTest {

    private static final long TICKET_ID = 10L;
    private static final long APPROVAL_ID = 77L;
    private static final long TEAM_ID = 5L;
    private static final long REQUESTER_ID = 100L;
    private static final long SUPERVISOR_ID = 200L;

    @Mock
    private TicketApprovalRepository approvalRepository;
    @Mock
    private TicketRepository ticketRepository;
    @Mock
    private SupportTeamMemberRepository memberRepository;
    @Mock
    private TicketHistoryService historyService;
    @Mock
    private AuditLogService auditLogService;
    @Mock
    private CurrentUserProvider currentUserProvider;
    @Mock
    private ApplicationEventPublisher publisher;

    @InjectMocks
    private TicketApprovalService service;

    private User supervisor;
    private Ticket ticket;

    @BeforeEach
    void setUp() {
        SupportTeam team = mock(SupportTeam.class);
        lenient().when(team.getId()).thenReturn(TEAM_ID);

        User requester = mock(User.class);
        lenient().when(requester.getId()).thenReturn(REQUESTER_ID);

        ticket = mock(Ticket.class);
        lenient().when(ticket.getId()).thenReturn(TICKET_ID);
        lenient().when(ticket.getSupportTeam()).thenReturn(team);
        lenient().when(ticket.getRequester()).thenReturn(requester);
        lenient().when(ticket.getTicketNumber()).thenReturn("TKT-TEST-0001");

        supervisor = mock(User.class);
        lenient().when(supervisor.getId()).thenReturn(SUPERVISOR_ID);
        lenient().when(supervisor.getFullName()).thenReturn("Supervisor Test");
        lenient().when(supervisor.hasRole(RoleCode.ADMIN)).thenReturn(false);

        when(currentUserProvider.getCurrentUser()).thenReturn(supervisor);
        when(ticketRepository.findById(TICKET_ID)).thenReturn(Optional.of(ticket));
        lenient().when(memberRepository.existsBySupportTeamIdAndUserIdAndMemberRoleAndIsActiveTrue(
                TEAM_ID, SUPERVISOR_ID, TeamMemberRole.SUPERVISOR)).thenReturn(true);
    }

    private TicketApproval pendingApproval(long requestedBy) {
        TicketApproval approval = new TicketApproval(TICKET_ID, requestedBy, Instant.now().minusSeconds(60));
        ReflectionTestUtils.setField(approval, "id", APPROVAL_ID);
        when(approvalRepository.findByTicketIdForUpdate(TICKET_ID)).thenReturn(Optional.of(approval));
        return approval;
    }

    @Test
    void approve_shouldDecideAuditAndNotifyRequester() {
        TicketApproval approval = pendingApproval(REQUESTER_ID);

        var response = service.approve(TICKET_ID);

        assertThat(response.status()).isEqualTo(ApprovalStatus.APPROVED);
        assertThat(approval.getDecidedBy()).isEqualTo(SUPERVISOR_ID);
        verify(auditLogService).record(
                SUPERVISOR_ID, AuditAction.APPROVAL_APPROVED, AuditEntityType.TICKET_APPROVAL,
                String.valueOf(APPROVAL_ID));

        ArgumentCaptor<TicketNotificationEvent> event = ArgumentCaptor.forClass(TicketNotificationEvent.class);
        verify(publisher).publishEvent(event.capture());
        assertThat(event.getValue().type()).isEqualTo(NotificationType.APPROVAL_APPROVED);
        assertThat(event.getValue().recipientId()).isEqualTo(REQUESTER_ID);
    }

    @Test
    void approve_whenAlreadyDecided_shouldThrowConflictWithoutSideEffects() {
        TicketApproval approval = pendingApproval(REQUESTER_ID);
        approval.approve(999L, Instant.now());

        assertThatThrownBy(() -> service.approve(TICKET_ID)).isInstanceOf(ConflictException.class);

        verifyNoInteractions(auditLogService, publisher, historyService);
    }

    @Test
    void approve_ownTicket_shouldBeDenied() {
        pendingApproval(SUPERVISOR_ID);

        assertThatThrownBy(() -> service.approve(TICKET_ID)).isInstanceOf(AccessDeniedException.class);

        verify(auditLogService, never()).record(anyLong(), any(), any(), any());
    }

    @Test
    void approve_supervisorOutsideTeam_shouldBeDenied() {
        when(memberRepository.existsBySupportTeamIdAndUserIdAndMemberRoleAndIsActiveTrue(
                TEAM_ID, SUPERVISOR_ID, TeamMemberRole.SUPERVISOR)).thenReturn(false);

        assertThatThrownBy(() -> service.approve(TICKET_ID)).isInstanceOf(AccessDeniedException.class);

        verifyNoInteractions(approvalRepository);
    }

    @Test
    void reject_shouldStoreTrimmedReason() {
        TicketApproval approval = pendingApproval(REQUESTER_ID);

        var response = service.reject(TICKET_ID, new RejectApprovalRequest("  budget not approved  "));

        assertThat(response.status()).isEqualTo(ApprovalStatus.REJECTED);
        assertThat(approval.getRejectionReason()).isEqualTo("budget not approved");
        verify(auditLogService).record(
                SUPERVISOR_ID, AuditAction.APPROVAL_REJECTED, AuditEntityType.TICKET_APPROVAL,
                String.valueOf(APPROVAL_ID));
    }

    @Test
    void reject_blankReason_shouldBeRejectedByDomain() {
        TicketApproval approval = pendingApproval(REQUESTER_ID);

        assertThatThrownBy(() -> service.reject(TICKET_ID, new RejectApprovalRequest("   ")))
                .isInstanceOf(IllegalArgumentException.class);

        assertThat(approval.getStatus()).isEqualTo(ApprovalStatus.PENDING);
        verifyNoInteractions(auditLogService, publisher);
    }
}
