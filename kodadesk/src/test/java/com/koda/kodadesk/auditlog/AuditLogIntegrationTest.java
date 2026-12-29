package com.koda.kodadesk.auditlog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.common.filter.CorrelationIdFilter;
import com.koda.kodadesk.support.AbstractIntegrationTest;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;

import jakarta.servlet.http.Cookie;

class AuditLogIntegrationTest extends AbstractIntegrationTest {

    @Test
    @DisplayName("Approve mencatat audit dengan actorId, action, entityType, entityId, dan correlationId request")
    void approve_shouldWriteCompleteAuditEntry() throws Exception {
        SupportTeam team = createTeam("Audit Team");
        var category = createCategory(team, "Audit Access", true);
        User supervisor = createUser("spv.audit", RoleCode.SUPERVISOR);
        addMember(team, supervisor, TeamMemberRole.SUPERVISOR);
        Cookie requester = login(createUser("req.audit", RoleCode.REQUESTER));
        long ticketId = createTicket(requester, category.getId(), "Audit ticket");

        var response = mockMvc.perform(post("/api/tickets/{id}/approval/approve", ticketId)
                .cookie(login(supervisor)))
                .andExpect(status().isOk())
                .andReturn().getResponse();

        String correlationId = response.getHeader(CorrelationIdFilter.HEADER_NAME);
        long approvalId = objectMapper.readTree(response.getContentAsString()).get("id").asLong();

        Map<String, Object> row = jdbcTemplate.queryForMap("""
                SELECT actor_id, action, entity_type, entity_id, correlation_id
                FROM audit_logs
                WHERE action = 'APPROVAL_APPROVED' AND entity_id = ?
                """, String.valueOf(approvalId));

        assertThat(((Number) row.get("actor_id")).longValue()).isEqualTo(supervisor.getId());
        assertThat(row.get("entity_type")).isEqualTo("TICKET_APPROVAL");
        assertThat(correlationId).isNotBlank();
        assertThat(row.get("correlation_id")).isEqualTo(correlationId);
    }

    @Test
    @DisplayName("Audit log tidak menyimpan password, JWT, atau API key")
    void auditLog_shouldNeverContainSecrets() throws Exception {
        User user = createUser("req.secret", RoleCode.REQUESTER);
        Cookie token = login(user);

        List<String> columns = jdbcTemplate.queryForList("""
                SELECT column_name FROM information_schema.columns
                WHERE table_name = 'audit_logs'
                """, String.class);
        assertThat(columns).noneMatch(c -> c.matches("(?i).*(password|token|secret|api_?key|jwt).*"));

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT * FROM audit_logs WHERE actor_id = ?", user.getId());
        assertThat(rows).isNotEmpty();
        assertThat(rows).anyMatch(r -> "LOGIN_SUCCESS".equals(r.get("action")));
        for (Map<String, Object> r : rows) {
            for (Object value : r.values()) {
                String text = String.valueOf(value);
                assertThat(text).doesNotContain(PASSWORD);
                assertThat(text).doesNotContain(token.getValue());
                assertThat(text).doesNotContainIgnoringCase("bearer");
            }
        }
    }
}
