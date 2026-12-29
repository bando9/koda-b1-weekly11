package com.koda.kodadesk.ticket.attachments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import javax.imageio.ImageIO;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.support.AbstractIntegrationTest;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;

import jakarta.servlet.http.Cookie;

class AttachmentSecurityIntegrationTest extends AbstractIntegrationTest {

    @Value("${kodadesk.storage.root-directory}")
    private String storageRoot;

    private Cookie requesterCookie;
    private Cookie supervisorCookie;
    private long ticketId;

    @BeforeEach
    void setUp() throws Exception {
        SupportTeam team = createTeam("Attachment Team");
        var category = createCategory(team, "Attachment Hardware", false);
        User supervisor = createUser("spv.attach", RoleCode.SUPERVISOR);
        addMember(team, supervisor, TeamMemberRole.SUPERVISOR);

        requesterCookie = login(createUser("req.attach", RoleCode.REQUESTER));
        supervisorCookie = login(supervisor);
        ticketId = createTicket(requesterCookie, category.getId(), "Layar retak");
    }

    private static byte[] pngBytes() throws Exception {
        BufferedImage image = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }

    private static byte[] pdfBytes() throws Exception {
        try (PDDocument document = new PDDocument()) {
            document.addPage(new PDPage());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            document.save(out);
            return out.toByteArray();
        }
    }

    private long upload(Cookie cookie, String path, MockMultipartFile file) throws Exception {
        String body = mockMvc.perform(multipart(path).file(file).cookie(cookie))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }

    private long createComment(Cookie cookie, String content, boolean internal) throws Exception {
        String body = mockMvc.perform(post("/api/tickets/{id}/comments", ticketId)
                .cookie(cookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\": \"%s\", \"isInternal\": %s}".formatted(content, internal)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }

    @Test
    @DisplayName("PNG & PDF valid diterima, disimpan dengan nama unik di luar resources, dan bisa diunduh pemilik")
    void validUploads_shouldBeStoredUniquelyAndDownloadable() throws Exception {
        String path = "/api/tickets/" + ticketId + "/attachments";
        long first = upload(requesterCookie, path,
                new MockMultipartFile("file", "bukti.png", "image/png", pngBytes()));
        long second = upload(requesterCookie, path,
                new MockMultipartFile("file", "bukti.png", "image/png", pngBytes()));
        upload(requesterCookie, path,
                new MockMultipartFile("file", "invoice.pdf", "application/pdf", pdfBytes()));

        List<String> stored = jdbcTemplate.queryForList(
                "SELECT stored_filename FROM ticket_attachments WHERE id IN (?, ?)", String.class, first, second);
        assertThat(stored).hasSize(2).doesNotHaveDuplicates().noneMatch(name -> name.contains("bukti"));

        String storagePath = jdbcTemplate.queryForObject(
                "SELECT storage_path FROM ticket_attachments WHERE id = ?", String.class, first);
        assertThat(storagePath).doesNotContain("static").doesNotContain("public");
        String storedFileId = stored.get(0).substring(0, stored.get(0).indexOf('.'));
        assertThat(Files.exists(Path.of(storageRoot).resolve(storedFileId))).isTrue();

        mockMvc.perform(get("/api/tickets/{t}/attachments/{a}/download", ticketId, first).cookie(requesterCookie))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.startsWith("attachment;")));

        mockMvc.perform(get("/api/tickets/{t}/attachments", ticketId).cookie(requesterCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    @DisplayName("Ekstensi terlarang, signature palsu, MIME tidak cocok, dan file > 5 MB ditolak")
    void invalidUploads_shouldBeRejected() throws Exception {
        String path = "/api/tickets/" + ticketId + "/attachments";

        mockMvc.perform(multipart(path).cookie(requesterCookie)
                .file(new MockMultipartFile("file", "malware.exe", "application/octet-stream", new byte[] { 1, 2 })))
                .andExpect(status().isUnsupportedMediaType());

        mockMvc.perform(multipart(path).cookie(requesterCookie)
                .file(new MockMultipartFile("file", "fake.png", "image/png", "<script>alert(1)</script>".getBytes())))
                .andExpect(status().isUnsupportedMediaType());

        mockMvc.perform(multipart(path).cookie(requesterCookie)
                .file(new MockMultipartFile("file", "photo.png", "application/pdf", pngBytes())))
                .andExpect(status().isUnsupportedMediaType());

        byte[] tooLarge = new byte[5 * 1024 * 1024 + 1];
        mockMvc.perform(multipart(path).cookie(requesterCookie)
                .file(new MockMultipartFile("file", "big.pdf", "application/pdf", tooLarge)))
                .andExpect(status().isContentTooLarge());

        Long count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_attachments WHERE ticket_id = ?", Long.class, ticketId);
        assertThat(count).isZero();
    }

    @Test
    @DisplayName("Requester lain tidak bisa melihat/mengunduh/upload attachment tiket orang lain")
    void otherRequester_shouldBeDenied() throws Exception {
        long attachmentId = upload(requesterCookie, "/api/tickets/" + ticketId + "/attachments",
                new MockMultipartFile("file", "bukti.png", "image/png", pngBytes()));
        Cookie stranger = login(createUser("req.stranger", RoleCode.REQUESTER));

        mockMvc.perform(get("/api/tickets/{t}/attachments", ticketId).cookie(stranger))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/tickets/{t}/attachments/{a}/download", ticketId, attachmentId).cookie(stranger))
                .andExpect(status().isForbidden());
        mockMvc.perform(multipart("/api/tickets/" + ticketId + "/attachments").cookie(stranger)
                .file(new MockMultipartFile("file", "x.png", "image/png", pngBytes())))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Attachment Internal Note tersembunyi & tidak bisa diunduh REQUESTER, terlihat oleh staff")
    void internalNoteAttachment_shouldBeHiddenFromRequester() throws Exception {
        long internalComment = createComment(supervisorCookie, "Catatan internal", true);
        long internalAttachment = upload(supervisorCookie,
                "/api/tickets/" + ticketId + "/comments/" + internalComment + "/attachments",
                new MockMultipartFile("file", "internal.pdf", "application/pdf", pdfBytes()));

        long publicComment = createComment(requesterCookie, "Balasan publik", false);
        long publicAttachment = upload(requesterCookie,
                "/api/tickets/" + ticketId + "/comments/" + publicComment + "/attachments",
                new MockMultipartFile("file", "public.png", "image/png", pngBytes()));

        mockMvc.perform(get("/api/tickets/{t}/attachments", ticketId).cookie(requesterCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(publicAttachment))
                .andExpect(jsonPath("$[0].commentId").value(publicComment))
                .andExpect(jsonPath("$[0].internal").value(false));

        mockMvc.perform(get("/api/tickets/{t}/attachments/{a}/download", ticketId, internalAttachment)
                .cookie(requesterCookie))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/tickets/{t}/attachments", ticketId).cookie(supervisorCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.id == " + internalAttachment + ")].internal").value(true));

        mockMvc.perform(get("/api/tickets/{t}/attachments/{a}/download", ticketId, internalAttachment)
                .cookie(supervisorCookie))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Hanya penulis komentar yang boleh melampirkan file ke komentarnya")
    void commentAttachment_onlyAuthorMayUpload() throws Exception {
        long internalComment = createComment(supervisorCookie, "Catatan internal", true);

        mockMvc.perform(multipart("/api/tickets/" + ticketId + "/comments/" + internalComment + "/attachments")
                .file(new MockMultipartFile("file", "sneaky.png", "image/png", pngBytes()))
                .cookie(requesterCookie))
                .andExpect(status().isForbidden());

        mockMvc.perform(multipart("/api/tickets/" + ticketId + "/comments/999999999/attachments")
                .file(new MockMultipartFile("file", "missing.png", "image/png", pngBytes()))
                .cookie(requesterCookie))
                .andExpect(status().isNotFound());
    }
}
