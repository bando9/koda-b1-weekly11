package com.koda.kodadesk.report.services;

import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.UncheckedIOException;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.services.AuditLogService;
import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.report.dtos.ApprovalReportFilter;
import com.koda.kodadesk.report.dtos.ApprovalReportRow;
import com.koda.kodadesk.report.dtos.ReportScopeResponse;
import com.koda.kodadesk.report.dtos.TicketReportFilter;
import com.koda.kodadesk.report.dtos.TicketReportRow;
import com.koda.kodadesk.report.repositories.ReportQueryRepository;
import com.koda.kodadesk.report.support.CsvSanitizer;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteam.repositories.SupportTeamRepository;
import com.koda.kodadesk.supportteammember.repositories.SupportTeamMemberRepository;
import com.koda.kodadesk.ticket.dtos.PageResponse;
import com.koda.kodadesk.ticket.exceptions.AccessDeniedException;
import com.koda.kodadesk.ticket.exceptions.InvalidTicketRequestException;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class ReportService {

    /** Rows fetched per database round trip while streaming CSV. */
    public static final int EXPORT_BATCH_SIZE = 500;
    public static final int MAX_PREVIEW_PAGE_SIZE = 100;
    /** Report date filters and CSV timestamps use WIB, matching the UI. */
    public static final ZoneId REPORT_ZONE = ZoneId.of("Asia/Jakarta");

    private static final DateTimeFormatter CSV_TIMESTAMP = DateTimeFormatter.ISO_OFFSET_DATE_TIME
            .withZone(REPORT_ZONE);

    private static final String[] TICKET_HEADERS = {
            "Ticket Number", "Title", "Requester", "Category", "Priority",
            "Support Team", "Assignee", "Status", "Created At", "Resolved At" };

    private static final String[] APPROVAL_HEADERS = {
            "Approval ID", "Ticket Number", "Category", "Requester", "Support Team",
            "Approval Status", "Approver", "Rejection Reason", "Requested At", "Decided At" };

    private final ReportQueryRepository reportRepository;
    private final SupportTeamMemberRepository memberRepository;
    private final SupportTeamRepository supportTeamRepository;
    private final AuditLogService auditLogService;
    private final TransactionTemplate exportTransaction;

    public ReportService(
            ReportQueryRepository reportRepository,
            SupportTeamMemberRepository memberRepository,
            SupportTeamRepository supportTeamRepository,
            AuditLogService auditLogService,
            PlatformTransactionManager transactionManager) {
        this.reportRepository = reportRepository;
        this.memberRepository = memberRepository;
        this.supportTeamRepository = supportTeamRepository;
        this.auditLogService = auditLogService;

        // Streaming runs on an async thread after the request thread returns, so the
        // export opens its own read-only transaction. REPEATABLE_READ keeps every
        // batch on the same snapshot so offset pagination cannot skip or repeat rows.
        this.exportTransaction = new TransactionTemplate(transactionManager);
        this.exportTransaction.setReadOnly(true);
        this.exportTransaction.setIsolationLevel(TransactionDefinition.ISOLATION_REPEATABLE_READ);
    }

    /** Which support teams the actor may report on. Resolved on the request thread. */
    public record ReportScope(boolean allTeams, List<Long> teamIds) {
        List<Long> queryTeamIds() {
            // JPQL "IN ()" is invalid, so an empty scope uses a sentinel id that never matches.
            return teamIds.isEmpty() ? List.of(-1L) : teamIds;
        }
    }

    record DateRange(Instant from, Instant to) {
    }

    @Transactional(readOnly = true)
    public ReportScopeResponse describeScope(User actor) {
        ReportScope scope = resolveScope(actor, null);
        List<SupportTeam> teams = scope.allTeams()
                ? supportTeamRepository.findAllByOrderByNameAsc()
                : supportTeamRepository.findAllById(scope.teamIds()).stream()
                        .sorted(Comparator.comparing(SupportTeam::getName))
                        .toList();

        return new ReportScopeResponse(
                scope.allTeams(),
                teams.stream()
                        .map(team -> new ReportScopeResponse.TeamOption(team.getId(), team.getCode(), team.getName()))
                        .toList());
    }

    // ---------------------------------------------------------------- Ticket report

    @Transactional(readOnly = true)
    public PageResponse<TicketReportRow> previewTickets(TicketReportFilter filter, int page, int size, User actor) {
        TicketReportFilter safeFilter = filter == null ? emptyTicketFilter() : filter;
        ReportScope scope = resolveScope(actor, safeFilter.supportTeamId());
        DateRange range = toRange(safeFilter.from(), safeFilter.to());

        return PageResponse.from(reportRepository.pageTicketReport(
                scope.allTeams(), scope.queryTeamIds(),
                safeFilter.status(), safeFilter.priority(), safeFilter.categoryId(),
                safeFilter.supportTeamId(), safeFilter.assigneeId(),
                range.from(), range.to(),
                previewPage(page, size)));
    }

    /**
     * Authorizes, validates and audits on the calling (request) thread, then returns
     * a body that streams the CSV in fixed-size batches.
     */
    public StreamingResponseBody exportTickets(TicketReportFilter filter, User actor) {
        TicketReportFilter safeFilter = filter == null ? emptyTicketFilter() : filter;
        ReportScope scope = resolveScope(actor, safeFilter.supportTeamId());
        DateRange range = toRange(safeFilter.from(), safeFilter.to());

        auditLogService.record(
                actor.getId(),
                AuditAction.REPORT_EXPORT_REQUESTED,
                AuditEntityType.REPORT,
                "TICKET_REPORT");

        return output -> writeCsv(
                output,
                TICKET_HEADERS,
                pageable -> reportRepository.sliceTicketReport(
                        scope.allTeams(), scope.queryTeamIds(),
                        safeFilter.status(), safeFilter.priority(), safeFilter.categoryId(),
                        safeFilter.supportTeamId(), safeFilter.assigneeId(),
                        range.from(), range.to(),
                        pageable),
                row -> new Object[] {
                        row.ticketNumber(),
                        row.title(),
                        row.requester(),
                        row.category(),
                        row.priority(),
                        row.supportTeam(),
                        row.assignee(),
                        row.status(),
                        row.createdAt(),
                        row.resolvedAt() });
    }

    // -------------------------------------------------------------- Approval report

    @Transactional(readOnly = true)
    public PageResponse<ApprovalReportRow> previewApprovals(ApprovalReportFilter filter, int page, int size,
            User actor) {
        ApprovalReportFilter safeFilter = filter == null ? emptyApprovalFilter() : filter;
        ReportScope scope = resolveScope(actor, safeFilter.supportTeamId());
        DateRange range = toRange(safeFilter.from(), safeFilter.to());

        return PageResponse.from(reportRepository.pageApprovalReport(
                scope.allTeams(), scope.queryTeamIds(),
                safeFilter.status(), safeFilter.categoryId(), safeFilter.supportTeamId(),
                range.from(), range.to(),
                previewPage(page, size)));
    }

    public StreamingResponseBody exportApprovals(ApprovalReportFilter filter, User actor) {
        ApprovalReportFilter safeFilter = filter == null ? emptyApprovalFilter() : filter;
        ReportScope scope = resolveScope(actor, safeFilter.supportTeamId());
        DateRange range = toRange(safeFilter.from(), safeFilter.to());

        auditLogService.record(
                actor.getId(),
                AuditAction.REPORT_EXPORT_REQUESTED,
                AuditEntityType.REPORT,
                "APPROVAL_REPORT");

        return output -> writeCsv(
                output,
                APPROVAL_HEADERS,
                pageable -> reportRepository.sliceApprovalReport(
                        scope.allTeams(), scope.queryTeamIds(),
                        safeFilter.status(), safeFilter.categoryId(), safeFilter.supportTeamId(),
                        range.from(), range.to(),
                        pageable),
                row -> new Object[] {
                        row.approvalId(),
                        row.ticketNumber(),
                        row.category(),
                        row.requester(),
                        row.supportTeam(),
                        row.approvalStatus(),
                        row.approver(),
                        row.rejectionReason(),
                        row.requestedAt(),
                        row.decidedAt() });
    }

    // ----------------------------------------------------------------------- Helpers

    public ReportScope resolveScope(User actor, Long requestedTeamId) {
        if (actor.hasRole(RoleCode.ADMIN)) {
            return new ReportScope(true, List.of());
        }
        if (!actor.hasRole(RoleCode.SUPERVISOR)) {
            throw new AccessDeniedException("Only SUPERVISOR or ADMIN can access reports");
        }

        List<Long> managedTeamIds = memberRepository.findManagedTeamIdsBySupervisorId(actor.getId());
        if (requestedTeamId != null && !managedTeamIds.contains(requestedTeamId)) {
            throw new AccessDeniedException("You can only report on support teams you supervise");
        }
        return new ReportScope(false, List.copyOf(managedTeamIds));
    }

    private <T> void writeCsv(
            OutputStream output,
            String[] headers,
            Function<Pageable, Slice<T>> batchLoader,
            Function<T, Object[]> rowMapper) throws IOException {
        Writer writer = new OutputStreamWriter(output, StandardCharsets.UTF_8);
        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader(headers)
                .setRecordSeparator("\r\n")
                .get();

        try (CSVPrinter printer = new CSVPrinter(writer, format)) {
            exportTransaction.executeWithoutResult(status -> {
                int pageNumber = 0;
                long written = 0;
                Slice<T> batch;
                do {
                    batch = batchLoader.apply(PageRequest.of(pageNumber++, EXPORT_BATCH_SIZE));
                    for (T row : batch.getContent()) {
                        printRecord(printer, rowMapper.apply(row));
                        written++;
                    }
                    flush(printer);
                } while (batch.hasNext());
                log.info("REPORT_EXPORT completed rows={} batches={}", written, pageNumber);
            });
        } catch (UncheckedIOException e) {
            // Client aborted or the connection broke mid-stream; headers are already sent.
            log.warn("REPORT_EXPORT interrupted: {}", e.getCause().getMessage());
            throw e.getCause();
        }
    }

    private void printRecord(CSVPrinter printer, Object[] values) {
        try {
            for (Object value : values) {
                printer.print(CsvSanitizer.sanitize(formatCell(value)));
            }
            printer.println();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private void flush(CSVPrinter printer) {
        try {
            printer.flush();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private String formatCell(Object value) {
        if (value == null) {
            return "";
        }
        if (value instanceof Instant instant) {
            return CSV_TIMESTAMP.format(instant.truncatedTo(ChronoUnit.SECONDS));
        }
        if (value instanceof Enum<?> enumValue) {
            return enumValue.name();
        }
        return value.toString();
    }

    private DateRange toRange(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidTicketRequestException("'from' date must be on or before 'to' date");
        }
        Instant start = from == null ? null : from.atStartOfDay(REPORT_ZONE).toInstant();
        // 'to' is inclusive for the user, so the query bound is the start of the next day.
        Instant end = to == null ? null : to.plusDays(1).atStartOfDay(REPORT_ZONE).toInstant();
        return new DateRange(start, end);
    }

    private Pageable previewPage(int page, int size) {
        if (page < 1) {
            throw new InvalidTicketRequestException("Page must be greater than or equal to 1");
        }
        if (size < 1 || size > MAX_PREVIEW_PAGE_SIZE) {
            throw new InvalidTicketRequestException("Page size must be between 1 and " + MAX_PREVIEW_PAGE_SIZE);
        }
        return PageRequest.of(page - 1, size);
    }

    private TicketReportFilter emptyTicketFilter() {
        return new TicketReportFilter(null, null, null, null, null, null, null);
    }

    private ApprovalReportFilter emptyApprovalFilter() {
        return new ApprovalReportFilter(null, null, null, null, null);
    }
}
