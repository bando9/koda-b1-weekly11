package com.koda.kodadesk.report;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.category.models.Category;
import com.koda.kodadesk.support.AbstractIntegrationTest;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;

import jakarta.servlet.http.Cookie;

class ReportExportIntegrationTest extends AbstractIntegrationTest {

    private static final String TICKET_EXPORT = "/api/reports/tickets/export";
    private static final String APPROVAL_EXPORT = "/api/reports/approvals/export";
    private static final String INJECTION_TITLE = "=SUM(A1:A2)";

    private SupportTeam teamA;
    private SupportTeam teamB;
    private Category categoryA;
    private User supervisorA;
    private Cookie supervisorCookie;
    private Cookie requesterCookie;
    private String ticketNumberA;
    private String ticketNumberB;
    private String approvalTicketNumber;

    @BeforeEach
    void setUp() throws Exception {
        teamA = createTeam("Report Team A");
        teamB = createTeam("Report Team B");
        categoryA = createCategory(teamA, "Report Hardware", false);
        Category approvalCategoryA = createCategory(teamA, "Report Access", true);
        Category categoryB = createCategory(teamB, "Report Network", false);

        supervisorA = createUser("spv.report", RoleCode.SUPERVISOR);
        addMember(teamA, supervisorA, TeamMemberRole.SUPERVISOR);

        requesterCookie = login(createUser("req.report", RoleCode.REQUESTER));
        supervisorCookie = login(supervisorA);

        ticketNumberA = ticketNumber(createTicket(requesterCookie, categoryA.getId(), INJECTION_TITLE));
        ticketNumberB = ticketNumber(createTicket(requesterCookie, categoryB.getId(), "Team B only"));
        approvalTicketNumber = ticketNumber(
                createTicket(requesterCookie, approvalCategoryA.getId(), "Needs approval"));
    }

    private String ticketNumber(long ticketId) {
        return jdbcTemplate.queryForObject("SELECT ticket_number FROM tickets WHERE id = ?", String.class, ticketId);
    }

    /** Runs a StreamingResponseBody request through MockMvc's async dispatch and returns the final response. */
    private MockHttpServletResponse streamCsv(MockHttpServletRequestBuilder request) throws Exception {
        MvcResult started = mockMvc.perform(request)
                .andExpect(request().asyncStarted())
                .andReturn();
        return mockMvc.perform(asyncDispatch(started))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse();
    }

    @Test
    @DisplayName("REQUESTER dan AGENT ditolak 403, anonymous 401")
    void nonReportRoles_shouldBeDenied() throws Exception {
        Cookie agentCookie = login(createUser("agent.report", RoleCode.AGENT));

        for (String url : new String[] { TICKET_EXPORT, APPROVAL_EXPORT, "/api/reports/tickets",
                "/api/reports/approvals" }) {
            mockMvc.perform(get(url).cookie(requesterCookie)).andExpect(status().isForbidden());
            mockMvc.perform(get(url).cookie(agentCookie)).andExpect(status().isForbidden());
            mockMvc.perform(get(url)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    @DisplayName("SUPERVISOR export ticket CSV: header aman, hanya tim sendiri, formula ter-escape")
    void supervisorTicketExport_shouldBeScopedAndSafe() throws Exception {
        MockHttpServletResponse response = streamCsv(get(TICKET_EXPORT).cookie(supervisorCookie));

        assertThat(response.getContentType()).isEqualTo("text/csv;charset=UTF-8");
        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION))
                .isEqualTo("attachment; filename=\"ticket-report.csv\"");
        assertThat(response.getHeader(HttpHeaders.CACHE_CONTROL))
                .isEqualTo("no-store, no-cache, must-revalidate");

        String csv = response.getContentAsString(StandardCharsets.UTF_8);
        String[] lines = csv.split("\r\n");
        assertThat(lines[0]).isEqualTo(
                "Ticket Number,Title,Requester,Category,Priority,Support Team,Assignee,Status,Created At,Resolved At");

        assertThat(csv).contains(ticketNumberA).contains(approvalTicketNumber);
        assertThat(csv).doesNotContain(ticketNumberB);

        String injectedLine = java.util.Arrays.stream(lines)
                .filter(line -> line.startsWith(ticketNumberA + ","))
                .findFirst().orElseThrow();
        assertThat(injectedLine).contains(",'=SUM(A1:A2),");
        assertThat(injectedLine).doesNotContain(",=SUM");
    }

    @Test
    @DisplayName("SUPERVISOR tidak bisa export tim lain (403), ADMIN bisa semua tim")
    void teamScope_shouldBeEnforced() throws Exception {
        mockMvc.perform(get(TICKET_EXPORT).cookie(supervisorCookie)
                .param("supportTeamId", String.valueOf(teamB.getId())))
                .andExpect(status().isForbidden());

        Cookie adminCookie = login(createUser("admin.report", RoleCode.ADMIN));
        String csv = streamCsv(get(TICKET_EXPORT).cookie(adminCookie)
                .param("supportTeamId", String.valueOf(teamB.getId())))
                .getContentAsString(StandardCharsets.UTF_8);

        assertThat(csv).contains(ticketNumberB).doesNotContain(ticketNumberA);
    }

    @Test
    @DisplayName("Filter tiket (category, status, tanggal) diterapkan pada export")
    void ticketFilters_shouldApply() throws Exception {
        String csv = streamCsv(get(TICKET_EXPORT).cookie(supervisorCookie)
                .param("categoryId", String.valueOf(categoryA.getId()))
                .param("status", "OPEN")
                .param("from", "2000-01-01")
                .param("to", "2999-12-31"))
                .getContentAsString(StandardCharsets.UTF_8);
        assertThat(csv).contains(ticketNumberA).doesNotContain(approvalTicketNumber);

        String closedOnly = streamCsv(get(TICKET_EXPORT).cookie(supervisorCookie)
                .param("categoryId", String.valueOf(categoryA.getId()))
                .param("status", "CLOSED"))
                .getContentAsString(StandardCharsets.UTF_8);
        assertThat(closedOnly.split("\r\n")).hasSize(1);
    }

    @Test
    @DisplayName("Approval report CSV berisi approval PENDING di scope supervisor")
    void approvalExport_shouldContainScopedApprovals() throws Exception {
        MockHttpServletResponse response = streamCsv(get(APPROVAL_EXPORT).cookie(supervisorCookie)
                .param("status", "PENDING"));

        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION))
                .isEqualTo("attachment; filename=\"approval-report.csv\"");
        String csv = response.getContentAsString(StandardCharsets.UTF_8);
        assertThat(csv.split("\r\n")[0]).isEqualTo(
                "Approval ID,Ticket Number,Category,Requester,Support Team,Approval Status,Approver,Rejection Reason,Requested At,Decided At");
        assertThat(csv).contains(approvalTicketNumber).contains(",PENDING,");
        assertThat(csv).doesNotContain(ticketNumberA);
    }

    @Test
    @DisplayName("Export tercatat sebagai REPORT_EXPORT_REQUESTED di audit_logs")
    void export_shouldBeAudited() throws Exception {
        streamCsv(get(APPROVAL_EXPORT).cookie(supervisorCookie));

        Long count = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM audit_logs
                WHERE actor_id = ? AND action = 'REPORT_EXPORT_REQUESTED'
                  AND entity_type = 'REPORT' AND entity_id = 'APPROVAL_REPORT'
                  AND correlation_id IS NOT NULL
                """, Long.class, supervisorA.getId());
        assertThat(count).isEqualTo(1);
    }

    @Test
    @DisplayName("Endpoint scope hanya mengembalikan tim yang disupervisi")
    void scope_shouldListSupervisedTeamsOnly() throws Exception {
        mockMvc.perform(get("/api/reports/scope").cookie(supervisorCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.allTeams").value(false))
                .andExpect(jsonPath("$.teams.length()").value(1))
                .andExpect(jsonPath("$.teams[0].id").value(teamA.getId()));

        mockMvc.perform(get("/api/reports/scope").cookie(requesterCookie))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Preview JSON terpaginasi dan validasi filter tanggal")
    void preview_shouldPageAndValidate() throws Exception {
        mockMvc.perform(get("/api/reports/tickets").cookie(supervisorCookie)
                .param("categoryId", String.valueOf(categoryA.getId()))
                .param("page", "1").param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].ticketNumber").value(ticketNumberA))
                .andExpect(jsonPath("$.items[0].title").value(INJECTION_TITLE))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get(TICKET_EXPORT).cookie(supervisorCookie)
                .param("from", "2026-12-31").param("to", "2026-12-01"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get(TICKET_EXPORT).cookie(supervisorCookie).param("status", "NOT_A_STATUS"))
                .andExpect(status().isBadRequest());
    }
}
