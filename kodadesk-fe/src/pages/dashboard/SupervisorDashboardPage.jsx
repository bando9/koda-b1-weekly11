import { useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Inbox,
  PlayCircle,
  Ticket,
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
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { AssignAgentModal } from "@/components/shared/AssignAgentModal";

// Mock data sementara sesuai screenshot spv-dashboard.png
// Nanti tinggal diganti hasil fetch GET /api/dashboard/supervisor
const MOCK_PENDING_APPROVALS = [
  {
    id: "KD-0504",
    title: "Permintaan akses ERP",
    requester: "Rani",
    category: "Access Request",
    requestedAt: "22 Dec 2026, 09:30 WIB",
    approvalStatus: "AWAITING_APPROVAL",
  },
];

const INITIAL_TEAM_QUEUE = [
  {
    id: "KD-0504",
    title: "Permintaan akses ERP",
    category: "Access Request",
    priority: "MEDIUM",
    status: "OPEN",
    approvalStatus: "AWAITING_APPROVAL",
    assignee: "Unassigned",
    createdAt: "22 Dec, 09:30",
  },
  {
    id: "KD-0502",
    title: "Permintaan akses VPN",
    category: "Access Request",
    priority: "MEDIUM",
    status: "RESOLVED",
    approvalStatus: "APPROVED",
    assignee: "Bayu",
    createdAt: "22 Dec, 09:00",
  },
  {
    id: "KD-0501",
    title: "Laptop tidak menyala",
    category: "Hardware Repair",
    priority: "HIGH",
    status: "OPEN",
    approvalStatus: "NOT_REQUIRED",
    assignee: "Unassigned",
    createdAt: "22 Dec, 08:45",
  },
];

export function SupervisorDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teamTickets, setTeamTickets] = useState(INITIAL_TEAM_QUEUE);
  const [assignTarget, setAssignTarget] = useState(null);

  const displayName = user?.fullName || user?.name || user?.username || "Dimas";

  const openCount = teamTickets.filter((t) => t.status === "OPEN").length;
  const unassignedCount = teamTickets.filter(
    (t) => t.assignee === "Unassigned",
  ).length;
  const pendingApprovalCount = MOCK_PENDING_APPROVALS.length;
  const inProgressCount = teamTickets.filter(
    (t) => t.status === "IN_PROGRESS",
  ).length;

  const formatStat = (value) => String(value).padStart(2, "0");

  const handleConfirmAssign = (agentName) => {
    if (!assignTarget) return;
    setTeamTickets((prev) =>
      prev.map((t) =>
        t.id === assignTarget.id ? { ...t, assignee: agentName } : t,
      ),
    );
    setAssignTarget(null);
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Header Mobile */}
      <div className="flex flex-col gap-1 md:hidden">
        <h1 className="text-page-heading text-text-primary">Dashboard</h1>
        <p className="text-body text-text-secondary">
          Welcome, {displayName}. Here&apos;s your team overview.
        </p>
        <span className="mt-1 text-xs font-semibold tracking-wide text-primary uppercase">
          Supervisor Workspace
        </span>
      </div>

      {/* Header Desktop */}
      <div className="hidden flex-col gap-4 md:flex md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wider text-primary uppercase">
            SUPERVISOR WORKSPACE
          </span>
          <h1 className="text-page-heading text-text-primary">Dashboard</h1>
          <p className="text-body text-text-secondary">
            Monitor tickets, assign work, and review requests for IT Support.
          </p>
        </div>

        <AppButton
          variant="secondary"
          onClick={() => navigate("/team-tickets")}
          className="w-auto"
        >
          View Team Tickets
        </AppButton>
      </div>

      {/* KPI Summary Cards (2 kolom di mobile/tablet, 4 kolom di desktop) */}
      <section className="grid grid-cols-2 gap-3.5 md:gap-4 lg:grid-cols-4">
        <StatCard
          value={formatStat(openCount)}
          label="Team Open Tickets"
          icon={Ticket}
          tone="blue"
        />
        <StatCard
          value={formatStat(unassignedCount)}
          label="Unassigned"
          icon={Inbox}
          tone="blue"
        />
        <StatCard
          value={formatStat(pendingApprovalCount)}
          label="Pending Approvals"
          icon={ClipboardCheck}
          tone="amber"
        />
        <StatCard
          value={formatStat(inProgressCount)}
          label="In Progress"
          icon={PlayCircle}
          tone="blue"
        />
      </section>

      {/* Action Card Khusus Mobile: Team actions */}
      <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-5 shadow-none md:hidden">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold text-text-primary">
            Team actions
          </h2>
          <p className="text-xs text-text-secondary">
            {pendingApprovalCount === 0
              ? "No requests are awaiting an approval decision."
              : pendingApprovalCount === 1
                ? "One request is awaiting an approval decision."
                : `${pendingApprovalCount} requests are awaiting an approval decision.`}
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-1">
          <AppButton
            variant="primary"
            className="w-full"
            onClick={() => navigate("/approvals")}
          >
            Approval Requests
          </AppButton>
          <AppButton
            variant="secondary"
            className="w-full"
            onClick={() => navigate("/reports")}
          >
            Reports
          </AppButton>
        </div>
      </Card>

      {/* Approval Queue Section (Desktop) */}
      <section className="hidden flex-col gap-3 md:flex">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-section-heading text-text-primary">
              Approval Queue
            </h2>
            <p className="text-body text-text-secondary">
              Requests that need a decision in your team.
            </p>
          </div>

          <Link
            to="/approvals"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            <span>View all approvals</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {MOCK_PENDING_APPROVALS.length === 0 ? (
          <Card className="rounded-surface border border-border bg-surface p-6 text-center text-body text-text-secondary shadow-none">
            No pending approval requests right now.
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {MOCK_PENDING_APPROVALS.map((item) => (
              <Card
                key={item.id}
                className="flex flex-col gap-4 rounded-surface border border-border bg-surface px-6 py-4 shadow-none sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-0.5">
                  <Link
                    to={`/approvals/${item.id}`}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {item.id}
                  </Link>
                  <span className="text-base font-semibold text-text-primary">
                    {item.title}
                  </span>
                  <span className="text-xs text-text-secondary">
                    {item.requester} · {item.category} · {item.requestedAt}
                  </span>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <StatusBadge status={item.approvalStatus} />
                  <AppButton
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/approvals/${item.id}`)}
                  >
                    Review Approval
                  </AppButton>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Team Ticket Queue Section (Desktop) */}
      <section className="hidden flex-col gap-3 md:flex">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-section-heading text-text-primary">
              Team Ticket Queue
            </h2>
            <p className="text-body text-text-secondary">
              Recent tickets in your support team.
            </p>
          </div>

          <Link
            to="/team-tickets"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            <span>View all team tickets</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <Card className="overflow-hidden rounded-surface border border-border bg-surface shadow-none">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                  <TableHead className="px-6 text-xs font-medium text-text-secondary">
                    Ticket
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Priority
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Ticket status
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Approval status
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Assignee
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    <span className="inline-flex items-center gap-1">
                      Created at
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </TableHead>
                  <TableHead className="px-6 text-xs font-medium text-text-secondary">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {teamTickets.map((ticket) => {
                  const canQuickAssign =
                    ticket.status === "OPEN" &&
                    ticket.assignee === "Unassigned" &&
                    (ticket.approvalStatus === "NOT_REQUIRED" ||
                      ticket.approvalStatus === "APPROVED");

                  return (
                    <TableRow
                      key={ticket.id}
                      className="border-b border-border transition-colors hover:bg-background/40"
                    >
                      <TableCell className="px-6 py-4">
                        <div className="flex flex-col">
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            {ticket.id}
                          </Link>
                          <span className="font-medium text-text-primary">
                            {ticket.title}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 text-text-secondary">
                        {ticket.category}
                      </TableCell>
                      <TableCell className="py-4">
                        <StatusBadge status={ticket.priority} />
                      </TableCell>
                      <TableCell className="py-4">
                        <StatusBadge status={ticket.status} />
                      </TableCell>
                      <TableCell className="py-4">
                        <StatusBadge status={ticket.approvalStatus} />
                      </TableCell>
                      <TableCell className="py-4 text-text-secondary">
                        {ticket.assignee}
                      </TableCell>
                      <TableCell className="py-4 text-text-secondary">
                        {ticket.createdAt}
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex flex-col items-start gap-0.5">
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                          >
                            <span>View</span>
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>

                          {canQuickAssign && (
                            <button
                              type="button"
                              onClick={() => setAssignTarget(ticket)}
                              className="text-sm font-semibold text-primary hover:underline"
                            >
                              Assign
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Footer / Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
            <span>
              Showing 1–{teamTickets.length} of {teamTickets.length} tickets
            </span>
            <div className="flex items-center gap-3">
              <span>Rows per page: 10</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled
                  aria-label="Previous page"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft font-semibold text-primary">
                  1
                </span>
                <button
                  type="button"
                  disabled
                  aria-label="Next page"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </Card>
      </section>

      <AssignAgentModal
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
        ticketId={assignTarget?.id || ""}
        ticketTitle={assignTarget?.title || ""}
        supportTeam={assignTarget?.supportTeam || "IT Support"}
        currentAssignee={assignTarget?.assignee || "Unassigned"}
        onConfirm={handleConfirmAssign}
      />
    </div>
  );
}
