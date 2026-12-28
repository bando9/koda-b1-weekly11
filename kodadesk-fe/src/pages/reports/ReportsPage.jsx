import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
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
import { cn } from "@/lib/utils";
import { ReportScopeBanner } from "./comopnents/ReportScopeBanner";
import { TicketReportFilters } from "./comopnents/TicketReportFilters";
import { ApprovalReportFilters } from "./comopnents/ApprovalReportFilters";

const INITIAL_TICKET_FILTERS = {
  status: "ALL",
  type: "ALL",
  priority: "ALL",
  category: "ALL",
  team: "IT Support",
  assignee: "ALL",
  dateFrom: "",
  dateTo: "",
};

const INITIAL_APPROVAL_FILTERS = {
  status: "ALL",
  category: "ALL",
  team: "IT Support",
  dateFrom: "",
  dateTo: "",
};

const MOCK_TICKET_ROWS = [
  {
    id: "KD-0501",
    title: "Laptop tidak menyala",
    category: "Hardware Repair",
    type: "INCIDENT",
    priority: "HIGH",
    status: "OPEN",
    approvalStatus: "NOT_REQUIRED",
    team: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec · 08:40",
    resolvedAt: "—",
    closedAt: "—",
  },
  {
    id: "KD-0502",
    title: "Permintaan akses VPN",
    category: "Access Request",
    type: "REQUEST",
    priority: "MEDIUM",
    status: "RESOLVED",
    approvalStatus: "APPROVED",
    team: "IT Support",
    assignee: "Bayu",
    createdAt: "22 Dec · 09:00",
    resolvedAt: "22 Dec · 10:00",
    closedAt: "—",
  },
  {
    id: "KD-0503",
    title: "Permintaan laptop baru",
    category: "Asset Request",
    type: "REQUEST",
    priority: "MEDIUM",
    status: "OPEN",
    approvalStatus: "REJECTED",
    team: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec · 09:05",
    resolvedAt: "—",
    closedAt: "—",
  },
  {
    id: "KD-0504",
    title: "Permintaan akses ERP",
    category: "Access Request",
    type: "REQUEST",
    priority: "MEDIUM",
    status: "OPEN",
    approvalStatus: "AWAITING_APPROVAL",
    team: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec · 09:30",
    resolvedAt: "—",
    closedAt: "—",
  },
];

const MOCK_APPROVAL_ROWS = [
  {
    id: "KD-0504",
    title: "Permintaan akses ERP",
    requester: "Rani",
    category: "Access Request",
    priority: "MEDIUM",
    ticketStatus: "OPEN",
    assignee: "Unassigned",
    team: "IT Support",
    approvalStatus: "AWAITING_APPROVAL",
    requestedAt: "22 Dec · 09:30",
    decidedBy: "—",
    decidedAt: "—",
    rejectionReason: "—",
  },
  {
    id: "KD-0503",
    title: "Permintaan laptop baru",
    requester: "Rani",
    category: "Asset Request",
    priority: "MEDIUM",
    ticketStatus: "OPEN",
    assignee: "Unassigned",
    team: "IT Support",
    approvalStatus: "REJECTED",
    requestedAt: "22 Dec · 09:05",
    decidedBy: "Dimas",
    decidedAt: "22 Dec · 09:20",
    rejectionReason: "Laptop existing masih layak digunakan.",
  },
  {
    id: "KD-0502",
    title: "Permintaan akses VPN",
    requester: "Rani",
    category: "Access Request",
    priority: "MEDIUM",
    ticketStatus: "RESOLVED",
    assignee: "Bayu",
    team: "IT Support",
    approvalStatus: "APPROVED",
    requestedAt: "22 Dec · 09:00",
    decidedBy: "Dimas",
    decidedAt: "22 Dec · 09:10",
    rejectionReason: "—",
  },
];

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

export function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = (user?.roles || [])
    .map((r) => String(r).toUpperCase())
    .includes("ADMIN");

  const activeScopeTitle = isAdmin ? "Authorized scope" : "IT Support";

  const [activeTab, setActiveTab] = useState("ticket"); // "ticket" | "approval"

  // State filter Ticket Report (draft vs applied)
  const [ticketDraft, setTicketDraft] = useState(INITIAL_TICKET_FILTERS);
  const [ticketApplied, setTicketApplied] = useState(INITIAL_TICKET_FILTERS);

  // State filter Approval Report (draft vs applied)
  const [approvalDraft, setApprovalDraft] = useState(INITIAL_APPROVAL_FILTERS);
  const [approvalApplied, setApprovalApplied] = useState(
    INITIAL_APPROVAL_FILTERS,
  );

  // State export CSV: "idle" | "exporting" | "ready" | "error"
  const [exportState, setExportState] = useState("idle");
  const [exportedFilename, setExportedFilename] = useState("");

  // State layar konfirmasi CSV Export khusus mobile
  const [showMobileExportView, setShowMobileExportView] = useState(false);

  const filteredTickets = useMemo(() => {
    return MOCK_TICKET_ROWS.filter((row) => {
      if (ticketApplied.status !== "ALL" && row.status !== ticketApplied.status)
        return false;
      if (ticketApplied.type !== "ALL" && row.type !== ticketApplied.type)
        return false;
      if (
        ticketApplied.priority !== "ALL" &&
        row.priority !== ticketApplied.priority
      )
        return false;
      if (
        ticketApplied.category !== "ALL" &&
        row.category !== ticketApplied.category
      )
        return false;
      if (
        ticketApplied.assignee !== "ALL" &&
        row.assignee !== ticketApplied.assignee
      )
        return false;
      return true;
    });
  }, [ticketApplied]);

  const filteredApprovals = useMemo(() => {
    return MOCK_APPROVAL_ROWS.filter((row) => {
      if (
        approvalApplied.status !== "ALL" &&
        row.approvalStatus !== approvalApplied.status
      )
        return false;
      if (
        approvalApplied.category !== "ALL" &&
        row.category !== approvalApplied.category
      )
        return false;
      return true;
    });
  }, [approvalApplied]);

  const activeRowsCount =
    activeTab === "ticket" ? filteredTickets.length : filteredApprovals.length;

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    setExportState("idle");
    setExportedFilename("");
  };

  const handleExportCsv = ({ openMobileView = false } = {}) => {
    if (exportState === "exporting") return;
    setExportState("exporting");

    setTimeout(() => {
      const dateStamp = "2026-12-22";
      const fileName =
        activeTab === "ticket"
          ? `koda-ticket-report-${dateStamp}.csv`
          : `koda-approval-report-${dateStamp}.csv`;

      setExportedFilename(fileName);
      setExportState("ready");

      if (openMobileView) {
        setShowMobileExportView(true);
      }
    }, 800);
  };

  // --- VIEW KHUSUS MOBILE: LAYAR CSV EXPORT ---
  if (showMobileExportView) {
    return (
      <div className="flex flex-col gap-5 md:hidden">
        <button
          type="button"
          onClick={() => setShowMobileExportView(false)}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Reports</span>
        </button>

        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">CSV Export</h1>
          <p className="text-body text-text-secondary">Your filtered report.</p>
        </div>

        <div className="rounded-control border border-primary/20 bg-primary-soft/50 px-4 py-3.5 text-sm">
          <p className="font-semibold text-primary">CSV download requested</p>
          <p className="mt-1 text-xs leading-relaxed text-primary/90">
            The export includes all records matching your filters and
            permissions.
          </p>
        </div>

        <AppButton
          variant="primary"
          className="w-full"
          onClick={() => setShowMobileExportView(false)}
        >
          Back to Reports
        </AppButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <span className="hidden text-xs font-semibold tracking-wide text-primary uppercase md:block">
            Reporting Workspace
          </span>
          <h1 className="text-page-heading text-text-primary">Reports</h1>
          <p className="text-body text-text-secondary">
            <span className="md:hidden">
              Preview and export filtered records.
            </span>
            <span className="hidden md:inline">
              Review and export ticket and approval records.
            </span>
          </p>
        </div>

        {/* Tombol Export CSV Desktop */}
        <AppButton
          variant="primary"
          isLoading={exportState === "exporting"}
          onClick={() => handleExportCsv({ openMobileView: false })}
          className="hidden md:inline-flex md:w-auto"
        >
          {exportState !== "exporting" && (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {exportState === "exporting" ? "Exporting..." : "Export CSV"}
          </span>
        </AppButton>
      </div>

      {/* Tabs Mobile (Pill/Button Sejajar) */}
      <div className="flex items-center gap-2.5 md:hidden">
        <AppButton
          type="button"
          variant={activeTab === "ticket" ? "primary" : "secondary"}
          onClick={() => handleTabChange("ticket")}
        >
          Ticket Report
        </AppButton>
        <AppButton
          type="button"
          variant={activeTab === "approval" ? "primary" : "secondary"}
          onClick={() => handleTabChange("approval")}
        >
          Approval Report
        </AppButton>
      </div>

      {/* Tabs Desktop (Underline) */}
      <div className="hidden items-center gap-6 border-b border-border md:flex">
        <button
          type="button"
          onClick={() => handleTabChange("ticket")}
          className={cn(
            "relative pb-3 text-sm font-semibold transition-colors",
            activeTab === "ticket"
              ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
              : "text-text-secondary hover:text-text-primary",
          )}
        >
          Ticket Report
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("approval")}
          className={cn(
            "relative pb-3 text-sm font-semibold transition-colors",
            activeTab === "approval"
              ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
              : "text-text-secondary hover:text-text-primary",
          )}
        >
          Approval Report
        </button>
      </div>

      {/* Scope Banner Desktop (otomatis hidden di mobile) */}
      <ReportScopeBanner />

      {/* Export Status Banners Desktop */}
      {exportState === "ready" && (
        <div className="hidden items-start gap-3 rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800 md:flex">
          <Check
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="flex flex-col text-sm">
            <span className="font-semibold">CSV ready</span>
            <span className="text-xs text-emerald-700">
              {activeTab === "ticket" ? "Ticket" : "Approval"} report is ready:{" "}
              {exportedFilename}.
            </span>
          </div>
        </div>
      )}

      {exportState === "error" && (
        <div className="flex flex-col gap-3 rounded-control border border-red-200 bg-red-50 px-4 py-3 text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <div className="flex flex-col text-sm">
              <span className="font-semibold">Export failed</span>
              <span className="text-xs text-red-700">
                The download was interrupted. Your filters are unchanged.
              </span>
            </div>
          </div>

          <AppButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleExportCsv({ openMobileView: false })}
          >
            <Download className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Retry export</span>
          </AppButton>
        </div>
      )}

      {/* --- FILTER CARD MOBILE --- */}
      <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-4 shadow-none md:hidden">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-semibold tracking-wide text-primary uppercase">
            Active Scope
          </span>
          <span className="text-sm font-semibold text-text-primary">
            {activeScopeTitle}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="mobile-report-date"
            className="text-xs font-semibold text-text-primary"
          >
            {activeTab === "ticket" ? "Created Date" : "Requested Date"}
          </label>
          <input
            id="mobile-report-date"
            type="text"
            readOnly
            value="01 Dec 2026 – 22 Dec 2026"
            className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="mobile-report-status"
            className="text-xs font-semibold text-text-primary"
          >
            {activeTab === "ticket" ? "Ticket Status" : "Approval Status"}
          </label>
          <div className="relative">
            {activeTab === "ticket" ? (
              <select
                id="mobile-report-status"
                value={ticketApplied.status}
                onChange={(e) => {
                  const next = { ...ticketDraft, status: e.target.value };
                  setTicketDraft(next);
                  setTicketApplied(next);
                }}
                className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none focus:border-primary"
              >
                <option value="ALL">All statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            ) : (
              <select
                id="mobile-report-status"
                value={approvalApplied.status}
                onChange={(e) => {
                  const next = { ...approvalDraft, status: e.target.value };
                  setApprovalDraft(next);
                  setApprovalApplied(next);
                }}
                className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none focus:border-primary"
              >
                <option value="ALL">All statuses</option>
                <option value="AWAITING_APPROVAL">Awaiting Approval</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            )}
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
          </div>
        </div>
      </Card>

      {/* --- TOMBOL EXPORT CSV MOBILE --- */}
      <div className="flex flex-col gap-2 md:hidden">
        <AppButton
          variant="primary"
          isLoading={exportState === "exporting"}
          onClick={() => handleExportCsv({ openMobileView: true })}
          className="w-full"
        >
          {exportState !== "exporting" && (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {exportState === "exporting" ? "Exporting..." : "Export CSV"}
          </span>
        </AppButton>
        <p className="text-xs text-text-secondary">
          Exports include all records matching your current filters.
        </p>
      </div>

      {/* --- FILTERS CARD DESKTOP --- */}
      <div className="hidden md:block">
        {activeTab === "ticket" ? (
          <TicketReportFilters
            filters={ticketDraft}
            onChange={(key, value) =>
              setTicketDraft((prev) => ({ ...prev, [key]: value }))
            }
            onReset={() => {
              setTicketDraft(INITIAL_TICKET_FILTERS);
              setTicketApplied(INITIAL_TICKET_FILTERS);
            }}
            onApply={() => setTicketApplied(ticketDraft)}
          />
        ) : (
          <ApprovalReportFilters
            filters={approvalDraft}
            onChange={(key, value) =>
              setApprovalDraft((prev) => ({ ...prev, [key]: value }))
            }
            onReset={() => {
              setApprovalDraft(INITIAL_APPROVAL_FILTERS);
              setApprovalApplied(INITIAL_APPROVAL_FILTERS);
            }}
            onApply={() => setApprovalApplied(approvalDraft)}
          />
        )}
      </div>

      {/* --- PREVIEW CARD MOBILE --- */}
      <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-4 shadow-none md:hidden">
        <h2 className="text-sm font-semibold text-text-primary">Preview</h2>

        {activeTab === "ticket" ? (
          filteredTickets.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-secondary">
              No matching ticket records found.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredTickets.map((row) => (
                <Link
                  key={row.id}
                  to={`/tickets/${row.id}`}
                  className="flex flex-col gap-2 rounded-control border border-border p-3.5 transition-colors hover:bg-background/40"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-primary">{row.id}</span>
                    <span className="text-text-secondary">{row.category}</span>
                  </div>
                  <p className="text-sm font-semibold text-text-primary">
                    {row.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={row.status} />
                    <StatusBadge status={row.approvalStatus} />
                  </div>
                  <p className="text-xs text-text-secondary">
                    {PRIORITY_TEXT_MAP[row.priority] || row.priority} ·{" "}
                    {row.assignee}
                  </p>
                </Link>
              ))}
            </div>
          )
        ) : filteredApprovals.length === 0 ? (
          <p className="py-6 text-center text-xs text-text-secondary">
            No matching approval records found.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredApprovals.map((row) => (
              <Link
                key={row.id}
                to={`/tickets/${row.id}`}
                className="flex flex-col gap-2 rounded-control border border-border p-3.5 transition-colors hover:bg-background/40"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-primary">{row.id}</span>
                  <span className="text-text-secondary">{row.category}</span>
                </div>
                <p className="text-sm font-semibold text-text-primary">
                  {row.title}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={row.ticketStatus} />
                  <StatusBadge status={row.approvalStatus} />
                </div>
                <p className="text-xs text-text-secondary">
                  {PRIORITY_TEXT_MAP[row.priority] || row.priority} ·{" "}
                  {row.assignee}
                </p>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* --- REPORT PREVIEW HEADER DESKTOP --- */}
      <div className="hidden flex-col gap-1 sm:flex-row sm:items-end sm:justify-between md:flex">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-section-heading text-text-primary">
            Report preview
          </h2>
          <p className="text-xs text-text-secondary">
            Exports include all records matching your current filters.
          </p>
        </div>

        <span className="text-xs font-medium text-text-secondary">
          {activeRowsCount} matching{" "}
          {activeRowsCount === 1 ? "record" : "records"}
        </span>
      </div>

      {/* --- PREVIEW TABLE CARD DESKTOP --- */}
      <Card className="hidden overflow-hidden rounded-surface border border-border bg-surface shadow-none md:block">
        <div className="overflow-x-auto">
          {activeTab === "ticket" ? (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                  <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                    Ticket
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Title
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Priority
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Ticket Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Team
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Assignee
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Created
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Resolved
                  </TableHead>
                  <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                    Closed
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTickets.map((row) => (
                  <TableRow
                    key={row.id}
                    className="border-b border-border transition-colors hover:bg-background/40"
                  >
                    <TableCell className="px-6 py-4">
                      <Link
                        to={`/tickets/${row.id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {row.id}
                      </Link>
                    </TableCell>
                    <TableCell className="py-4 text-text-primary">
                      {row.title}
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
                      {row.team}
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {row.assignee}
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {row.createdAt}
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {row.resolvedAt}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-text-secondary">
                      {row.closedAt}
                    </TableCell>
                  </TableRow>
                ))}

                {filteredTickets.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={10}
                      className="py-10 text-center text-sm text-text-secondary"
                    >
                      No matching ticket records found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                  <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                    Ticket
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Requester
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Approval Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Requested
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Decided By
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                    Decided At
                  </TableHead>
                  <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                    Rejection Reason
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApprovals.map((row) => (
                  <TableRow
                    key={row.id}
                    className="border-b border-border transition-colors hover:bg-background/40"
                  >
                    <TableCell className="px-6 py-4">
                      <Link
                        to={`/tickets/${row.id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {row.id}
                      </Link>
                    </TableCell>
                    <TableCell className="py-4 text-text-primary">
                      {row.requester}
                    </TableCell>
                    <TableCell className="py-4">
                      <StatusBadge status={row.approvalStatus} />
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {row.requestedAt}
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {row.decidedBy}
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {row.decidedAt}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-text-secondary">
                      {row.rejectionReason}
                    </TableCell>
                  </TableRow>
                ))}

                {filteredApprovals.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-10 text-center text-sm text-text-secondary"
                    >
                      No matching approval records found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Footer / Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            {activeRowsCount === 0
              ? "Showing 0 records"
              : `Showing 1–${activeRowsCount} of ${activeRowsCount} ${
                  activeRowsCount === 1 ? "record" : "records"
                }`}
          </span>
          <div className="flex items-center gap-3">
            <span>Rows: 10</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled
                aria-label="Previous page"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-text-secondary disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary font-semibold text-white">
                1
              </span>
              <button
                type="button"
                disabled
                aria-label="Next page"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-text-secondary disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
