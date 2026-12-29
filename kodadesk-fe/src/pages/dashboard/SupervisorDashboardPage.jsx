import { useCallback, useEffect, useState } from "react";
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
import { StatusBanner } from "@/components/shared/StatusBanner";
import { AssignAgentModal } from "@/components/shared/AssignAgentModal";
import { ticketApi } from "@/services/ticketApi";
import { approvalApi } from "@/services/approvalApi";
import { formatDateTimeWIB } from "@/lib/dateFormat";

function normalizeApprovalStatus(status) {
  if (!status) return "NOT_REQUIRED";
  const upper = String(status).toUpperCase();
  if (upper === "PENDING") return "AWAITING_APPROVAL";
  return upper;
}

function mapDashboardData(ticketList, approvals) {
  const mappedTickets = ticketList.map((t, index) => {
    const approval = approvals[index];
    const approvalStatus = normalizeApprovalStatus(
      approval?.status || t.approvalStatus,
    );

    return {
      id: t.id,
      ticketNumber: t.ticketNumber || String(t.id),
      version: t.version,
      title: t.title,
      requester:
        t.requester?.fullName || t.requester?.name || t.requester || "—",
      category: t.category?.name || t.category || "—",
      supportTeamId: t.supportTeam?.id ?? t.supportTeamId ?? null,
      supportTeam: t.supportTeam?.name || t.supportTeam || "—",
      priority: t.priority,
      status: t.status,
      approvalStatus,
      assignee:
        t.assignee?.fullName || t.assignee?.name || t.assignee || "Unassigned",
      createdAt: formatDateTimeWIB(t.createdAt),
      requestedAt: formatDateTimeWIB(approval?.createdAt || t.createdAt),
    };
  });

  const pendingApprovals = mappedTickets.filter(
    (t) => t.approvalStatus === "AWAITING_APPROVAL",
  );

  return { mappedTickets, pendingApprovals };
}

export function SupervisorDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [teamTickets, setTeamTickets] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [assignTarget, setAssignTarget] = useState(null);

  const displayName =
    user?.fullName || user?.name || user?.username || "Supervisor";

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await ticketApi.getTeamTickets({ page: 1, size: 50 });
      const ticketList = Array.isArray(res)
        ? res
        : res?.content || res?.items || [];

      const approvals = await Promise.all(
        ticketList.map((t) =>
          approvalApi.getByTicketId(t.id).catch(() => null),
        ),
      );

      const { mappedTickets, pendingApprovals: pending } = mapDashboardData(
        ticketList,
        approvals,
      );
      setTeamTickets(mappedTickets);
      setPendingApprovals(pending);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load supervisor dashboard.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await ticketApi.getTeamTickets({ page: 1, size: 50 });
        if (cancelled) return;

        const ticketList = Array.isArray(res)
          ? res
          : res?.content || res?.items || [];

        const approvals = await Promise.all(
          ticketList.map((t) =>
            approvalApi.getByTicketId(t.id).catch(() => null),
          ),
        );
        if (cancelled) return;

        const { mappedTickets, pendingApprovals: pending } = mapDashboardData(
          ticketList,
          approvals,
        );
        setTeamTickets(mappedTickets);
        setPendingApprovals(pending);
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load supervisor dashboard.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const openCount = teamTickets.filter((t) => t.status === "OPEN").length;
  const unassignedCount = teamTickets.filter(
    (t) => t.assignee === "Unassigned",
  ).length;
  const pendingApprovalCount = pendingApprovals.length;
  const inProgressCount = teamTickets.filter(
    (t) => t.status === "IN_PROGRESS",
  ).length;

  const recentTickets = teamTickets.slice(0, 5);
  const formatStat = (value) => String(value).padStart(2, "0");

  const handleConfirmAssign = async (agentUserId) => {
    if (!assignTarget) return;
    setActionError("");
    try {
      await ticketApi.assignTicket(assignTarget.id, {
        agentUserId,
        version: assignTarget.version,
      });
      await fetchDashboard();
      setAssignTarget(null);
    } catch (err) {
      if (err?.status === 409) {
        setActionError(
          "Ticket was updated by another user. Latest data has been refreshed.",
        );
        await fetchDashboard();
        setAssignTarget(null);
      } else {
        setActionError(err?.message || "Failed to assign agent.");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading supervisor dashboard...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {(error || actionError) && (
        <StatusBanner variant="error" className="flex w-full">
          {error || actionError}
        </StatusBanner>
      )}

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
            Monitor tickets, assign work, and review requests for your support
            team.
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

        {pendingApprovals.length === 0 ? (
          <Card className="rounded-surface border border-border bg-surface p-6 text-center text-body text-text-secondary shadow-none">
            No pending approval requests right now.
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {pendingApprovals.slice(0, 3).map((item) => (
              <Card
                key={item.id}
                className="flex flex-col gap-4 rounded-surface border border-border bg-surface px-6 py-4 shadow-none sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-0.5">
                  <Link
                    to={`/approvals/${item.id}`}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {item.ticketNumber}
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
            {recentTickets.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-text-secondary">
                No tickets found in your support team yet.
              </div>
            ) : (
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
                  {recentTickets.map((ticket) => {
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
                              {ticket.ticketNumber}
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
            )}
          </div>

          {/* Footer / Pagination */}
          {recentTickets.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
              <span>
                Showing 1–{recentTickets.length} of {teamTickets.length} tickets
              </span>
              <div className="flex items-center gap-3">
                <span>Rows per page: 5</span>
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
          )}
        </Card>
      </section>

      <AssignAgentModal
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
        ticketId={assignTarget?.ticketNumber || ""}
        ticketTitle={assignTarget?.title || ""}
        supportTeam={assignTarget?.supportTeam || "IT Support"}
        supportTeamId={assignTarget?.supportTeamId ?? null}
        currentAssignee={assignTarget?.assignee || "Unassigned"}
        onConfirm={handleConfirmAssign}
      />
    </div>
  );
}
