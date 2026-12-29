package com.koda.kodadesk.ticket.approval;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.category.models.Category;
import com.koda.kodadesk.support.AbstractIntegrationTest;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;

import jakarta.servlet.http.Cookie;

class ApprovalWorkflowIntegrationTest extends AbstractIntegrationTest {

    private SupportTeam team;
    private Category approvalCategory;
    private User supervisor;
    private Cookie supervisorCookie;
    private Cookie requesterCookie;

    @BeforeEach
    void setUp() throws Exception {
        team = createTeam("Approval Team");
        approvalCategory = createCategory(team, "Access Request", true);
        supervisor = createUser("spv.approval", RoleCode.SUPERVISOR);
        addMember(team, supervisor, TeamMemberRole.SUPERVISOR);
        User requester = createUser("req.approval", RoleCode.REQUESTER);

        supervisorCookie = login(supervisor);
        requesterCookie = login(requester);
    }

    @Test
    @DisplayName("Supervisor tim dapat approve approval PENDING")
    void approve_shouldSucceed() throws Exception {
        long ticketId = createTicket(requesterCookie, approvalCategory.getId(), "Akses ERP");

        mockMvc.perform(post("/api/tickets/{id}/approval/approve", ticketId).cookie(supervisorCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.decidedBy").value(supervisor.getId()))
                .andExpect(jsonPath("$.decidedAt").isNotEmpty())
                .andExpect(jsonPath("$.rejectionReason").doesNotExist());
    }

    @Test
    @DisplayName("Supervisor tim dapat reject dengan alasan, alasan tersimpan")
    void reject_withReason_shouldSucceed() throws Exception {
        long ticketId = createTicket(requesterCookie, approvalCategory.getId(), "Laptop baru");

        mockMvc.perform(post("/api/tickets/{id}/approval/reject", ticketId)
                .cookie(supervisorCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"reason": "  Laptop lama masih layak  "}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.rejectionReason").value("Laptop lama masih layak"));
    }

    @Test
    @DisplayName("Reject tanpa alasan / alasan kosong ditolak 400 dan approval tetap PENDING")
    void reject_withoutReason_shouldReturn400() throws Exception {
        long ticketId = createTicket(requesterCookie, approvalCategory.getId(), "Akses VPN");

        mockMvc.perform(post("/api/tickets/{id}/approval/reject", ticketId)
                .cookie(supervisorCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.reason").exists());

        mockMvc.perform(post("/api/tickets/{id}/approval/reject", ticketId)
                .cookie(supervisorCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"reason": "   "}
                        """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/tickets/{id}/approval", ticketId).cookie(supervisorCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    @Test
    @DisplayName("Invalid decision: body rusak ditolak 400, tiket tanpa approval request 404")
    void invalidDecision_shouldBeRejected() throws Exception {
        long ticketId = createTicket(requesterCookie, approvalCategory.getId(), "Body rusak");

        mockMvc.perform(post("/api/tickets/{id}/approval/reject", ticketId)
                .cookie(supervisorCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\": "))
                .andExpect(status().isBadRequest());

        Category noApproval = createCategory(team, "Hardware", false);
        long plainTicketId = createTicket(requesterCookie, noApproval.getId(), "Tanpa approval");

        mockMvc.perform(post("/api/tickets/{id}/approval/approve", plainTicketId).cookie(supervisorCookie))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Keputusan ganda (approve/reject setelah final) ditolak 409 Conflict")
    void duplicateDecision_shouldReturn409() throws Exception {
        long ticketId = createTicket(requesterCookie, approvalCategory.getId(), "Duplicate");

        mockMvc.perform(post("/api/tickets/{id}/approval/approve", ticketId).cookie(supervisorCookie))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/tickets/{id}/approval/approve", ticketId).cookie(supervisorCookie))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/tickets/{id}/approval/reject", ticketId)
                .cookie(supervisorCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"reason": "terlambat"}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("Supervisor tidak boleh approve tiket yang ia ajukan sendiri (403)")
    void supervisorCannotApproveOwnTicket() throws Exception {
        User dualRole = createUser("spv.self", RoleCode.REQUESTER);
        grantRole(dualRole, RoleCode.SUPERVISOR);
        addMember(team, dualRole, TeamMemberRole.SUPERVISOR);
        Cookie dualCookie = login(dualRole);

        long ticketId = createTicket(dualCookie, approvalCategory.getId(), "Tiket sendiri");

        mockMvc.perform(post("/api/tickets/{id}/approval/approve", ticketId).cookie(dualCookie))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Supervisor tim lain dan REQUESTER tidak boleh memutuskan approval (403)")
    void outOfScopeActors_shouldBeForbidden() throws Exception {
        long ticketId = createTicket(requesterCookie, approvalCategory.getId(), "Scope");

        User otherSupervisor = createUser("spv.other", RoleCode.SUPERVISOR);
        addMember(createTeam("Other Team"), otherSupervisor, TeamMemberRole.SUPERVISOR);

        mockMvc.perform(post("/api/tickets/{id}/approval/approve", ticketId).cookie(login(otherSupervisor)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/tickets/{id}/approval/approve", ticketId).cookie(requesterCookie))
                .andExpect(status().isForbidden());
    }
}
