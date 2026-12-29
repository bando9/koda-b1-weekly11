package com.koda.kodadesk.report.controllers;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.auth.security.CurrentUserProvider;
import com.koda.kodadesk.report.dtos.ApprovalReportFilter;
import com.koda.kodadesk.report.dtos.ApprovalReportRow;
import com.koda.kodadesk.report.dtos.ReportScopeResponse;
import com.koda.kodadesk.report.dtos.TicketReportFilter;
import com.koda.kodadesk.report.dtos.TicketReportRow;
import com.koda.kodadesk.report.services.ReportService;
import com.koda.kodadesk.ticket.dtos.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "Ticket & approval reports with scoped CSV export (SUPERVISOR/ADMIN)")
public class ReportController {
    static final MediaType TEXT_CSV_UTF8 = MediaType.parseMediaType("text/csv; charset=UTF-8");

    private final ReportService reportService;
    private final CurrentUserProvider currentUserProvider;

    @GetMapping("/scope")
    @Operation(summary = "Support teams the current user may report on")
    public ReportScopeResponse scope() {
        return reportService.describeScope(currentActor());
    }

    @GetMapping("/tickets")
    @Operation(summary = "Preview ticket report (paged JSON)")
    public PageResponse<TicketReportRow> previewTickets(
            @ModelAttribute TicketReportFilter filter,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return reportService.previewTickets(filter, page, size, currentActor());
    }

    @GetMapping("/tickets/export")
    @Operation(summary = "Export ticket report as CSV (streamed)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "CSV stream", content = @Content(mediaType = "text/csv", schema = @Schema(type = "string", format = "binary"))),
            @ApiResponse(responseCode = "400", description = "Invalid filter", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
            @ApiResponse(responseCode = "403", description = "Not SUPERVISOR/ADMIN or team outside scope", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    })
    public ResponseEntity<StreamingResponseBody> exportTickets(@ModelAttribute TicketReportFilter filter) {
        StreamingResponseBody body = reportService.exportTickets(filter, currentActor());
        return csvResponse("ticket-report.csv", body);
    }

    @GetMapping("/approvals")
    @Operation(summary = "Preview approval report (paged JSON)")
    public PageResponse<ApprovalReportRow> previewApprovals(
            @ModelAttribute ApprovalReportFilter filter,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return reportService.previewApprovals(filter, page, size, currentActor());
    }

    @GetMapping("/approvals/export")
    @Operation(summary = "Export approval report as CSV (streamed)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "CSV stream", content = @Content(mediaType = "text/csv", schema = @Schema(type = "string", format = "binary"))),
            @ApiResponse(responseCode = "400", description = "Invalid filter", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
            @ApiResponse(responseCode = "403", description = "Not SUPERVISOR/ADMIN or team outside scope", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    })
    public ResponseEntity<StreamingResponseBody> exportApprovals(@ModelAttribute ApprovalReportFilter filter) {
        StreamingResponseBody body = reportService.exportApprovals(filter, currentActor());
        return csvResponse("approval-report.csv", body);
    }

    private User currentActor() {
        // Requires the role both in the JWT and in the database (handles revoked roles).
        return currentUserProvider.requireAnyRole(RoleCode.SUPERVISOR, RoleCode.ADMIN);
    }

    private ResponseEntity<StreamingResponseBody> csvResponse(String filename, StreamingResponseBody body) {
        return ResponseEntity.ok()
                .contentType(TEXT_CSV_UTF8)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(filename)
                        .build()
                        .toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store, no-cache, must-revalidate")
                .header(HttpHeaders.PRAGMA, "no-cache")
                .header("X-Content-Type-Options", "nosniff")
                .body(body);
    }
}
