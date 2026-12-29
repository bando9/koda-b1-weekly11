package com.koda.kodadesk.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.MediaType;

import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.notification.dtos.TicketNotificationEvent;
import com.koda.kodadesk.notification.models.NotificationType;
import com.koda.kodadesk.support.AbstractIntegrationTest;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;

import jakarta.servlet.http.Cookie;

class NotificationAfterCommitIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    private List<String> notificationTypes(long userId, long ticketId) {
        return jdbcTemplate.queryForList(
                "SELECT type FROM notifications WHERE user_id = ? AND ticket_id = ? ORDER BY id",
                String.class, userId, ticketId);
    }

    private long countByTitle(String title) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM notifications WHERE title = ?", Long.class, title);
    }

    private TicketNotificationEvent event(User recipient, String title) {
        return new TicketNotificationEvent(
                "EVT-" + UUID.randomUUID(), recipient.getId(), null,
                NotificationType.TICKET_STATUS_CHANGED, title, "after-commit probe");
    }

    @Test
    @DisplayName("Event yang dipublish di transaksi yang COMMIT membuat notifikasi")
    void committedTransaction_shouldCreateNotification() {
        User recipient = createUser("req.commit", RoleCode.REQUESTER);
        String title = "commit-" + uniqueSuffix();

        transactionTemplate.executeWithoutResult(status -> {
            eventPublisher.publishEvent(event(recipient, title));
            // Not yet visible inside the publishing transaction: listener waits for commit.
            assertThat(countByTitle(title)).isZero();
        });

        assertThat(countByTitle(title)).isEqualTo(1);
    }

    @Test
    @DisplayName("Event yang dipublish di transaksi yang ROLLBACK tidak membuat notifikasi")
    void rolledBackTransaction_shouldNotCreateNotification() {
        User recipient = createUser("req.rollback", RoleCode.REQUESTER);
        String explicitRollback = "rollback-" + uniqueSuffix();
        String failedTx = "failed-" + uniqueSuffix();

        transactionTemplate.executeWithoutResult(status -> {
            eventPublisher.publishEvent(event(recipient, explicitRollback));
            status.setRollbackOnly();
        });

        assertThatThrownBy(() -> transactionTemplate.executeWithoutResult(status -> {
            eventPublisher.publishEvent(event(recipient, failedTx));
            throw new IllegalStateException("simulated failure after publish");
        })).isInstanceOf(IllegalStateException.class);

        assertThat(countByTitle(explicitRollback)).isZero();
        assertThat(countByTitle(failedTx)).isZero();
    }

    @Test
    @DisplayName("Create (approval), assign, reassign, resolve mempublish notifikasi ke penerima yang benar")
    void ticketLifecycle_shouldNotifyExpectedRecipients() throws Exception {
        SupportTeam team = createTeam("Notif Team");
        var approvalCategory = createCategory(team, "Notif Access", true);
        var plainCategory = createCategory(team, "Notif Hardware", false);
        User supervisor = createUser("spv.notif", RoleCode.SUPERVISOR);
        User agentA = createUser("agent.notif.a", RoleCode.AGENT);
        User agentB = createUser("agent.notif.b", RoleCode.AGENT);
        User requester = createUser("req.notif", RoleCode.REQUESTER);
        addMember(team, supervisor, TeamMemberRole.SUPERVISOR);
        addMember(team, agentA, TeamMemberRole.AGENT);
        addMember(team, agentB, TeamMemberRole.AGENT);

        Cookie requesterCookie = login(requester);
        Cookie supervisorCookie = login(supervisor);

        // create -> APPROVAL_REQUESTED to the team supervisor
        long approvalTicket = createTicket(requesterCookie, approvalCategory.getId(), "Need approval");
        assertThat(notificationTypes(requester.getId(), approvalTicket)).contains("TICKET_CREATED");
        assertThat(notificationTypes(supervisor.getId(), approvalTicket)).containsExactly("APPROVAL_REQUESTED");

        // create without approval -> no APPROVAL_REQUESTED
        long ticketId = createTicket(requesterCookie, plainCategory.getId(), "Printer jammed");
        assertThat(notificationTypes(supervisor.getId(), ticketId)).isEmpty();

        // assign -> TICKET_ASSIGNED, reassign -> TICKET_REASSIGNED (new assignee)
        long version = patchJson(supervisorCookie, ticketId, "assign",
                "{\"agentUserId\": %d, \"version\": 0}".formatted(agentA.getId()));
        assertThat(notificationTypes(agentA.getId(), ticketId)).containsExactly("TICKET_ASSIGNED");

        version = patchJson(supervisorCookie, ticketId, "assign",
                "{\"agentUserId\": %d, \"version\": %d}".formatted(agentB.getId(), version));
        assertThat(notificationTypes(agentB.getId(), ticketId)).containsExactly("TICKET_REASSIGNED");

        // start + resolve -> TICKET_RESOLVED to requester
        Cookie agentCookie = login(agentB);
        version = patchJson(agentCookie, ticketId, "start", "{\"version\": %d}".formatted(version));
        patchJson(agentCookie, ticketId, "resolve",
                "{\"resolutionSummary\": \"Roller diganti\", \"version\": %d}".formatted(version));

        assertThat(notificationTypes(requester.getId(), ticketId)).contains("TICKET_RESOLVED");
    }

    @Test
    @DisplayName("Aksi yang gagal (rollback) tidak menghasilkan notifikasi")
    void failedAssign_shouldNotCreateNotification() throws Exception {
        SupportTeam team = createTeam("Notif Fail Team");
        var category = createCategory(team, "Notif Fail", false);
        User supervisor = createUser("spv.notif.fail", RoleCode.SUPERVISOR);
        User outsider = createUser("agent.outsider", RoleCode.AGENT);
        addMember(team, supervisor, TeamMemberRole.SUPERVISOR);
        long ticketId = createTicket(login(createUser("req.notif.fail", RoleCode.REQUESTER)), category.getId(),
                "Rollback");

        mockMvc.perform(patch("/api/tickets/{id}/assign", ticketId)
                .cookie(login(supervisor))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"agentUserId\": %d, \"version\": 0}".formatted(outsider.getId())))
                .andExpect(status().isBadRequest());

        assertThat(notificationTypes(outsider.getId(), ticketId)).isEmpty();
    }

    private long patchJson(Cookie cookie, long ticketId, String action, String json) throws Exception {
        String body = mockMvc.perform(patch("/api/tickets/{id}/" + action, ticketId)
                .cookie(cookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("version").asLong();
    }
}
