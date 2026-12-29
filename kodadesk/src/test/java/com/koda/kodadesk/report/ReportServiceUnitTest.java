package com.koda.kodadesk.report;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.withSettings;
import static org.mockito.Mockito.when;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.SliceImpl;
import org.springframework.transaction.PlatformTransactionManager;

import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.services.AuditLogService;
import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.report.dtos.TicketReportFilter;
import com.koda.kodadesk.report.dtos.TicketReportRow;
import com.koda.kodadesk.report.repositories.ReportQueryRepository;
import com.koda.kodadesk.report.services.ReportService;
import com.koda.kodadesk.supportteam.repositories.SupportTeamRepository;
import com.koda.kodadesk.supportteammember.repositories.SupportTeamMemberRepository;
import com.koda.kodadesk.ticket.enums.TicketPriority;
import com.koda.kodadesk.ticket.enums.TicketStatus;
import com.koda.kodadesk.ticket.exceptions.AccessDeniedException;
import com.koda.kodadesk.ticket.exceptions.InvalidTicketRequestException;

@ExtendWith(MockitoExtension.class)
class ReportServiceUnitTest {

    @Mock
    private ReportQueryRepository repository;
    @Mock
    private SupportTeamMemberRepository memberRepository;
    @Mock
    private SupportTeamRepository supportTeamRepository;
    @Mock
    private AuditLogService auditLogService;
    @Mock
    private PlatformTransactionManager transactionManager;

    private ReportService service;
    private User admin;

    @BeforeEach
    void setUp() {
        service = new ReportService(repository, memberRepository, supportTeamRepository, auditLogService,
                transactionManager);
        admin = mock(User.class);
        lenient().when(admin.getId()).thenReturn(1L);
        lenient().when(admin.hasRole(RoleCode.ADMIN)).thenReturn(true);
    }

    private static TicketReportRow row(long id) {
        return new TicketReportRow(id, "TKT-" + id, "Title " + id, "Req", "Cat", TicketPriority.HIGH,
                "Team", null, TicketStatus.OPEN, Instant.parse("2026-12-29T02:00:00Z"), null);
    }

    private static TicketReportFilter noFilter() {
        return new TicketReportFilter(null, null, null, null, null, null, null);
    }

    @Test
    void export_shouldFetchInConstantBatchesUntilLastSlice() throws Exception {
        int batch = ReportService.EXPORT_BATCH_SIZE;
        List<TicketReportRow> first = IntStream.range(0, batch).mapToObj(i -> row(i + 1)).toList();
        List<TicketReportRow> second = List.of(row(batch + 1), row(batch + 2));

        when(repository.sliceTicketReport(anyBoolean(), anyCollection(), any(), any(), any(), any(), any(), any(),
                any(), any(Pageable.class)))
                .thenAnswer(inv -> {
                    Pageable p = inv.getArgument(9);
                    return p.getPageNumber() == 0
                            ? new SliceImpl<>(first, p, true)
                            : new SliceImpl<>(second, p, false);
                });

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        service.exportTickets(noFilter(), admin).writeTo(out);

        ArgumentCaptor<Pageable> pages = ArgumentCaptor.forClass(Pageable.class);
        verify(repository, times(2)).sliceTicketReport(anyBoolean(), anyCollection(), any(),
                any(), any(), any(), any(), any(), any(), pages.capture());
        assertThat(pages.getAllValues())
                .containsExactly(PageRequest.of(0, batch), PageRequest.of(1, batch));

        String[] lines = out.toString(StandardCharsets.UTF_8).split("\r\n");
        assertThat(lines).hasSize(1 + batch + 2);
        assertThat(lines[0]).startsWith("Ticket Number,Title,Requester,Category,Priority");
        assertThat(lines[1]).contains("2026-12-29T09:00:00+07:00");
        verify(auditLogService).record(1L, AuditAction.REPORT_EXPORT_REQUESTED, AuditEntityType.REPORT,
                "TICKET_REPORT");
    }

    @Test
    void supervisor_requestingUnmanagedTeam_shouldBeDeniedBeforeAudit() {
        User supervisor = mock(User.class, withSettings().strictness(Strictness.LENIENT));
        when(supervisor.getId()).thenReturn(2L);
        when(supervisor.hasRole(RoleCode.SUPERVISOR)).thenReturn(true);
        when(memberRepository.findManagedTeamIdsBySupervisorId(2L)).thenReturn(List.of(10L));

        TicketReportFilter otherTeam = new TicketReportFilter(null, null, null, 99L, null, null, null);

        assertThatThrownBy(() -> service.exportTickets(otherTeam, supervisor))
                .isInstanceOf(AccessDeniedException.class);
        verify(auditLogService, never()).record(any(), any(), any(), any());
    }

    @Test
    void invalidDateRange_shouldBeRejected() {
        TicketReportFilter reversed = new TicketReportFilter(null, null, null, null, null,
                LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1));

        assertThatThrownBy(() -> service.exportTickets(reversed, admin))
                .isInstanceOf(InvalidTicketRequestException.class);
    }
}
