import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { cn } from "@/lib/utils";
import { formatDateTimeWIB } from "@/lib/dateFormat";
import { saveBlob } from "@/services/api";
import { reportApi } from "@/services/reportApi";
import { ReportScopeBanner } from "./comopnents/ReportScopeBanner";
import { TicketReportFilters } from "./comopnents/TicketReportFilters";
import { ApprovalReportFilters } from "./comopnents/ApprovalReportFilters";

const PAGE_SIZE = 10;

const INITIAL_TICKET_FILTERS = {
  status: "ALL",
  priority: "ALL",
  categoryId: "ALL",
  supportTeamId: "ALL",
  assigneeId: "ALL",
  from: "",
  to: "",
};

const INITIAL_APPROVAL_FILTERS = {
  status: "ALL",
  categoryId: "ALL",
  supportTeamId: "ALL",
  from: "",
  to: "",
};

const EMPTY_PAGE = { items: [], page: 1, totalElements: 0, totalPages: 0 };

const REPORTS = {
  ticket: {
    label: "Ticket Report",
    exportLabel: "Export Ticket Report (CSV)",
    preview: reportApi.previewTickets,
    export: reportApi.exportTickets,
  },
  approval: {
    label: "Approval Report",
    exportLabel: "Export Approval Report (CSV)",
    preview: reportApi.previewApprovals,
    export: reportApi.exportApprovals,
  },
};

// Backend memakai PENDING; badge UI memakai AWAITING_APPROVAL
function approvalBadgeStatus(status) {
  return status === "PENDING" ? "AWAITING_APPROVAL" : status;
}

function toList(raw) {
  return Array.isArray(raw) ? raw : raw?.content || raw?.items || [];
}

function exportErrorMessage(err) {
  if (err?.status === 403) {
    return "You are not allowed to export this report or the selected team is outside your scope.";
  }
  if (err?.status === 400) {
    return err.message || "Some filters are invalid. Check the date range and try again.";
  }
  return err?.message || "The download was interrupted. Your filters are unchanged.";
}

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState("ticket");

  const [scope, setScope] = useState({ allTeams: false, teams: [] });
  const [categories, setCategories] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [masterError, setMasterError] = useState("");

  const [ticketDraft, setTicketDraft] = useState(INITIAL_TICKET_FILTERS);
  const [ticketApplied, setTicketApplied] = useState(INITIAL_TICKET_FILTERS);
  const [approvalDraft, setApprovalDraft] = useState(INITIAL_APPROVAL_FILTERS);
  const [approvalApplied, setApprovalApplied] = useState(
    INITIAL_APPROVAL_FILTERS,
  );
  const [page, setPage] = useState(1);

  const [preview, setPreview] = useState(EMPTY_PAGE);
  const [isPreviewLoading, setIsPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState("");

  // Export per jenis laporan: tombol masing-masing punya loading state sendiri
  const [exporting, setExporting] = useState({ ticket: false, approval: false });
  const [exportError, setExportError] = useState(null); // { type, message }
  const [exportedFile, setExportedFile] = useState("");
  const exportLock = useRef({ ticket: false, approval: false });

  const appliedFilters = activeTab === "ticket" ? ticketApplied : approvalApplied;

  // Master data: scope tim + kategori
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [scopeRes, categoryRes] = await Promise.all([
          reportApi.getScope(),
          reportApi.getCategories(),
        ]);
        if (cancelled) return;
        setScope({
          allTeams: Boolean(scopeRes?.allTeams),
          teams: toList(scopeRes?.teams),
        });
        setCategories(toList(categoryRes));
      } catch (err) {
        if (!cancelled) {
          setMasterError(err?.message || "Failed to load report filters.");
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Agent dropdown mengikuti tim yang dipilih di filter tiket
  const selectedTicketTeam = ticketDraft.supportTeamId;
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (selectedTicketTeam === "ALL") {
        setAssignees([]);
        return;
      }
      try {
        const members = await reportApi.getTeamMembers(selectedTicketTeam);
        if (cancelled) return;
        setAssignees(
          toList(members).filter((m) => m.teamMemberRole === "AGENT"),
        );
      } catch {
        if (!cancelled) setAssignees([]);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedTicketTeam]);

  // Preview data sesuai tab, filter yang sudah di-apply, dan halaman
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsPreviewLoading(true);
      setPreviewError("");
      try {
        const res = await REPORTS[activeTab].preview(appliedFilters, {
          page,
          size: PAGE_SIZE,
        });
        if (!cancelled) setPreview(res || EMPTY_PAGE);
      } catch (err) {
        if (!cancelled) {
          setPreview(EMPTY_PAGE);
          setPreviewError(err?.message || "Failed to load report preview.");
        }
      } finally {
        if (!cancelled) setIsPreviewLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [activeTab, appliedFilters, page]);

  const categoryOptions = useMemo(
    () => [
      { label: "All categories", value: "ALL" },
      ...categories.map((c) => ({ label: c.name, value: String(c.id) })),
    ],
    [categories],
  );

  const teamOptions = useMemo(
    () => [
      {
        label: scope.allTeams ? "All teams" : "All my teams",
        value: "ALL",
      },
      ...scope.teams.map((t) => ({ label: t.name, value: String(t.id) })),
    ],
    [scope],
  );

  const assigneeOptions = useMemo(
    () => [
      { label: "All assignees", value: "ALL" },
      ...assignees.map((m) => ({
        label: m.fullName || m.username,
        value: String(m.userId),
      })),
    ],
    [assignees],
  );

  const scopeText = scope.allTeams
    ? "All support teams · Admin access"
    : scope.teams.length > 0
      ? `${scope.teams.map((t) => t.name).join(", ")} · Supervised teams only`
      : "No supervised support team";

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    setPage(1);
    setExportedFile("");
  };

  const applyTicketFilters = () => {
    setTicketApplied(ticketDraft);
    setPage(1);
  };

  const applyApprovalFilters = () => {
    setApprovalApplied(approvalDraft);
    setPage(1);
  };

  const handleExport = async (type) => {
    // useRef mencegah double-click sebelum state disabled sempat ter-render
    if (exportLock.current[type]) return;
    exportLock.current[type] = true;
    setExporting((prev) => ({ ...prev, [type]: true }));
    setExportError(null);
    setExportedFile("");

    // Export memakai filter yang sedang di-apply pada laporan tersebut
    const filters = type === "ticket" ? ticketApplied : approvalApplied;
    try {
      const { blob, filename } = await REPORTS[type].export(filters);
      saveBlob(blob, filename);
      setExportedFile(filename);
    } catch (err) {
      setExportError({ type, message: exportErrorMessage(err) });
    } finally {
      exportLock.current[type] = false;
      setExporting((prev) => ({ ...prev, [type]: false }));
    }
  };

  const rows = preview?.items || [];
  const totalElements = preview?.totalElements || 0;
  const totalPages = preview?.totalPages || 0;
  const firstRow = totalElements === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(page * PAGE_SIZE, totalElements);

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1">
          <span className="hidden text-xs font-semibold tracking-wide text-primary uppercase md:block">
            Reporting Workspace
          </span>
          <h1 className="text-page-heading text-text-primary">Reports</h1>
          <p className="text-body text-text-secondary">
            Review and export ticket and approval records.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {Object.entries(REPORTS).map(([type, config]) => (
            <AppButton
              key={type}
              type="button"
              variant={activeTab === type ? "primary" : "secondary"}
              isLoading={exporting[type]}
              aria-busy={exporting[type]}
              onClick={() => handleExport(type)}
              className="w-full sm:w-auto"
            >
              {!exporting[type] && (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{exporting[type] ? "Exporting..." : config.exportLabel}</span>
            </AppButton>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-border">
        {Object.entries(REPORTS).map(([type, config]) => (
          <button
            key={type}
            type="button"
            onClick={() => handleTabChange(type)}
            className={cn(
              "relative pb-3 text-sm font-semibold transition-colors",
              activeTab === type
                ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                : "text-text-secondary hover:text-text-primary",
            )}
          >
            {config.label}
          </button>
        ))}
      </div>

      <ReportScopeBanner scopeText={scopeText} />

      {masterError && (
        <StatusBanner variant="error" className="flex w-full">
          {masterError}
        </StatusBanner>
      )}

      {/* Export status */}
      {exportedFile && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800"
        >
          <Check
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="flex flex-col text-sm">
            <span className="font-semibold">CSV downloaded</span>
            <span className="text-xs text-emerald-700">{exportedFile}</span>
          </div>
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-control border border-red-200 bg-red-50 px-4 py-3 text-red-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <div className="flex flex-col text-sm">
              <span className="font-semibold">
                {REPORTS[exportError.type].label} export failed
              </span>
              <span className="text-xs text-red-700">{exportError.message}</span>
            </div>
          </div>

          <AppButton
            type="button"
            variant="secondary"
            size="sm"
            isLoading={exporting[exportError.type]}
            onClick={() => handleExport(exportError.type)}
          >
            <Download className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Retry export</span>
          </AppButton>
        </div>
      )}

      {/* Filters */}
      {activeTab === "ticket" ? (
        <TicketReportFilters
          filters={ticketDraft}
          categoryOptions={categoryOptions}
          teamOptions={teamOptions}
          assigneeOptions={assigneeOptions}
          isApplying={isPreviewLoading}
          onChange={(key, value) =>
            setTicketDraft((prev) => ({
              ...prev,
              [key]: value,
              // Assignee tergantung tim; reset saat tim berganti
              ...(key === "supportTeamId" ? { assigneeId: "ALL" } : {}),
            }))
          }
          onReset={() => {
            setTicketDraft(INITIAL_TICKET_FILTERS);
            setTicketApplied(INITIAL_TICKET_FILTERS);
            setPage(1);
          }}
          onApply={applyTicketFilters}
        />
      ) : (
        <ApprovalReportFilters
          filters={approvalDraft}
          categoryOptions={categoryOptions}
          teamOptions={teamOptions}
          isApplying={isPreviewLoading}
          onChange={(key, value) =>
            setApprovalDraft((prev) => ({ ...prev, [key]: value }))
          }
          onReset={() => {
            setApprovalDraft(INITIAL_APPROVAL_FILTERS);
            setApprovalApplied(INITIAL_APPROVAL_FILTERS);
            setPage(1);
          }}
          onApply={applyApprovalFilters}
        />
      )}

      {/* Preview header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-section-heading text-text-primary">
            Report preview
          </h2>
          <p className="text-xs text-text-secondary">
            Exports include all records matching the applied filters and your
            permissions.
          </p>
        </div>
        <span className="text-xs font-medium text-text-secondary">
          {totalElements} matching {totalElements === 1 ? "record" : "records"}
        </span>
      </div>

      {previewError && (
        <StatusBanner variant="error" className="flex w-full">
          {previewError}
        </StatusBanner>
      )}

      {/* Preview table */}
      <Card className="overflow-hidden rounded-surface border border-border bg-surface shadow-none">
        <div className="overflow-x-auto" aria-busy={isPreviewLoading}>
          {activeTab === "ticket" ? (
            <TicketPreviewTable rows={rows} isLoading={isPreviewLoading} />
          ) : (
            <ApprovalPreviewTable rows={rows} isLoading={isPreviewLoading} />
          )}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            {totalElements === 0
              ? "Showing 0 records"
              : `Showing ${firstRow}–${lastRow} of ${totalElements}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1 || isPreviewLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-text-secondary disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="flex h-7 min-w-7 items-center justify-center rounded-md bg-primary px-2 font-semibold text-white">
              {page}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || isPreviewLoading}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-text-secondary disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

const HEAD_CLASS = "text-xs font-semibold text-text-secondary uppercase";

function PreviewStateRow({ colSpan, isLoading, emptyText }) {
  return (
    <TableRow>
      <TableCell
        colSpan={colSpan}
        className="py-10 text-center text-sm text-text-secondary"
      >
        {isLoading ? "Loading records..." : emptyText}
      </TableCell>
    </TableRow>
  );
}

function TicketPreviewTable({ rows, isLoading }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
          <TableHead className={cn(HEAD_CLASS, "px-6")}>Ticket</TableHead>
          <TableHead className={HEAD_CLASS}>Title</TableHead>
          <TableHead className={HEAD_CLASS}>Requester</TableHead>
          <TableHead className={HEAD_CLASS}>Category</TableHead>
          <TableHead className={HEAD_CLASS}>Priority</TableHead>
          <TableHead className={HEAD_CLASS}>Status</TableHead>
          <TableHead className={HEAD_CLASS}>Team</TableHead>
          <TableHead className={HEAD_CLASS}>Assignee</TableHead>
          <TableHead className={HEAD_CLASS}>Created</TableHead>
          <TableHead className={cn(HEAD_CLASS, "px-6")}>Resolved</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading || rows.length === 0 ? (
          <PreviewStateRow
            colSpan={10}
            isLoading={isLoading}
            emptyText="No matching ticket records found."
          />
        ) : (
          rows.map((row) => (
            <TableRow
              key={row.ticketId}
              className="border-b border-border transition-colors hover:bg-background/40"
            >
              <TableCell className="px-6 py-4">
                <Link
                  to={`/tickets/${row.ticketId}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {row.ticketNumber}
                </Link>
              </TableCell>
              <TableCell className="py-4 text-text-primary">{row.title}</TableCell>
              <TableCell className="py-4 text-text-secondary">
                {row.requester}
              </TableCell>
              <TableCell className="py-4 text-text-secondary">
                {row.category}
              </TableCell>
              <TableCell className="py-4">
                <StatusBadge status={row.priority} />
              </TableCell>
              <TableCell className="py-4">
                <StatusBadge status={row.status} />
              </TableCell>
              <TableCell className="py-4 text-text-secondary">
                {row.supportTeam}
              </TableCell>
              <TableCell className="py-4 text-text-secondary">
                {row.assignee || "Unassigned"}
              </TableCell>
              <TableCell className="py-4 whitespace-nowrap text-text-secondary">
                {formatDateTimeWIB(row.createdAt)}
              </TableCell>
              <TableCell className="px-6 py-4 whitespace-nowrap text-text-secondary">
                {formatDateTimeWIB(row.resolvedAt)}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function ApprovalPreviewTable({ rows, isLoading }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
          <TableHead className={cn(HEAD_CLASS, "px-6")}>Ticket</TableHead>
          <TableHead className={HEAD_CLASS}>Category</TableHead>
          <TableHead className={HEAD_CLASS}>Requester</TableHead>
          <TableHead className={HEAD_CLASS}>Team</TableHead>
          <TableHead className={HEAD_CLASS}>Approval Status</TableHead>
          <TableHead className={HEAD_CLASS}>Approver</TableHead>
          <TableHead className={HEAD_CLASS}>Requested</TableHead>
          <TableHead className={HEAD_CLASS}>Decided</TableHead>
          <TableHead className={cn(HEAD_CLASS, "px-6")}>
            Rejection Reason
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading || rows.length === 0 ? (
          <PreviewStateRow
            colSpan={9}
            isLoading={isLoading}
            emptyText="No matching approval records found."
          />
        ) : (
          rows.map((row) => (
            <TableRow
              key={row.approvalId}
              className="border-b border-border transition-colors hover:bg-background/40"
            >
              <TableCell className="px-6 py-4">
                <Link
                  to={`/tickets/${row.ticketId}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {row.ticketNumber}
                </Link>
              </TableCell>
              <TableCell className="py-4 text-text-secondary">
                {row.category}
              </TableCell>
              <TableCell className="py-4 text-text-primary">
                {row.requester}
              </TableCell>
              <TableCell className="py-4 text-text-secondary">
                {row.supportTeam}
              </TableCell>
              <TableCell className="py-4">
                <StatusBadge status={approvalBadgeStatus(row.approvalStatus)} />
              </TableCell>
              <TableCell className="py-4 text-text-secondary">
                {row.approver || "—"}
              </TableCell>
              <TableCell className="py-4 whitespace-nowrap text-text-secondary">
                {formatDateTimeWIB(row.requestedAt)}
              </TableCell>
              <TableCell className="py-4 whitespace-nowrap text-text-secondary">
                {formatDateTimeWIB(row.decidedAt)}
              </TableCell>
              <TableCell className="px-6 py-4 text-text-secondary">
                {row.rejectionReason || "—"}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
