import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Inbox,
  PlayCircle,
  Plus,
  Ticket,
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
import { useAuth } from "@/contexts/AuthContext";
import { AppButton } from "@/components/shared/AppButton";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useEffect, useState } from "react";
import { ticketApi } from "@/services/ticketApi";
import { StatusBanner } from "@/components/shared/StatusBanner";

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

export function RequesterDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const displayName = user?.fullName || user?.name || user?.username || "User";

  // Cari tiket terbaru yang butuh review resolusi (status RESOLVED)
  const resolvedTicket = recentTickets.find(
    (ticket) => ticket.status === "RESOLVED",
  );

  // Hitung angka KPI dari response GET /api/tickets/summary
  const stats = {
    total: summary?.total ?? recentTickets.length,
    open: summary?.open ?? 0,
    inProgress: summary?.inProgress ?? 0,
    resolved: summary?.resolved ?? 0,
    awaitingApproval:
      summary?.awaitingApproval ?? summary?.pendingApproval ?? 0,
  };

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        const [summaryRes, ticketsRes] = await Promise.all([
          ticketApi.getSummary(),
          ticketApi.getMyTickets({ page: 0, size: 5 }),
        ]);

        if (cancelled) return;

        setSummary(summaryRes);

        const list = Array.isArray(ticketsRes)
          ? ticketsRes
          : ticketsRes?.content || [];

        setRecentTickets(
          list.map((t) => ({
            ...t,
            category: t.category?.name || t.category || "—",
            assignee:
              t.assignee?.fullName ||
              t.assignee?.name ||
              t.assignee ||
              "Unassigned",
          })),
        );
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load dashboard data.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

      {/* Header Mobile & Tablet */}
      <div className="flex flex-col gap-1 lg:hidden">
        <h1 className="text-page-heading text-text-primary">Dashboard</h1>
        <p className="text-body text-text-secondary">
          Welcome, {displayName}. Here&apos;s your ticket overview.
        </p>
        <span className="mt-1 text-xs font-semibold tracking-wide text-primary uppercase md:hidden">
          Requester Workspace
        </span>
      </div>

      {/* Header Desktop */}
      <div className="hidden flex-col gap-4 lg:flex lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">
            Good morning, {displayName}.
          </h1>
          <p className="text-body text-text-secondary">
            Track your requests and see what needs your attention.
          </p>
        </div>
        <AppButton
          variant="primary"
          onClick={() => navigate("/tickets/new")}
          className="w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Ticket</span>
        </AppButton>
      </div>

      {/* Stat Cards (2 kolom di mobile & tablet, 4 kolom di desktop) */}
      <section className="grid grid-cols-2 gap-3.5 md:gap-4 lg:grid-cols-4">
        <StatCard
          value={isLoading ? "—" : stats.total}
          label="Total My Tickets"
          icon={Ticket}
          tone="blue"
        />
        <StatCard
          value={isLoading ? "—" : stats.open}
          label="Open"
          icon={Inbox}
          tone="blue"
        />
        <StatCard
          value={isLoading ? "—" : stats.inProgress}
          label="In Progress"
          icon={PlayCircle}
          tone="blue"
        />
        {/* Kartu ke-4: Resolved di mobile/tablet, Awaiting Approval di desktop */}
        <div className="lg:hidden">
          <StatCard
            value={isLoading ? "—" : stats.resolved}
            label="Resolved"
            icon={CheckCircle2}
            tone="blue"
          />
        </div>
        <div className="hidden lg:block">
          <StatCard
            value={isLoading ? "—" : stats.awaitingApproval}
            label="Awaiting Approval"
            icon={ClipboardCheck}
            tone="amber"
          />
        </div>
      </section>

      {/* Action Card Khusus Mobile: My tickets */}
      <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-5 shadow-none md:hidden">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold text-text-primary">
            My tickets
          </h2>
          <p className="text-xs text-text-secondary">
            Track requests and create a new ticket.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-1">
          <AppButton
            variant="primary"
            className="w-full"
            onClick={() => navigate("/tickets/new")}
          >
            Create Ticket
          </AppButton>
          <AppButton
            variant="secondary"
            className="w-full"
            onClick={() => navigate("/my-tickets")}
          >
            View My Tickets
          </AppButton>
        </div>
      </Card>

      {/* Recent My Tickets — Card List Khusus Tablet (md sampai lg) */}
      <Card className="hidden flex-col gap-4 rounded-surface border border-border bg-surface p-6 shadow-none md:flex lg:hidden">
        <h2 className="text-section-heading text-text-primary">
          Recent My Tickets
        </h2>

        {isLoading ? (
          <p className="text-sm text-text-secondary">Loading tickets...</p>
        ) : recentTickets.length === 0 ? (
          <p className="text-sm text-text-secondary">
            No tickets submitted yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {recentTickets.slice(0, 2).map((ticket) => {
              const ticketLabel = ticket.ticketNumber || ticket.id;
              return (
                <Link
                  key={ticket.id}
                  to={`/tickets/${ticket.id}`}
                  className="flex flex-col gap-2 rounded-control border border-border p-4 transition-colors hover:bg-background/40"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-primary">
                      {ticketLabel}
                    </span>
                    <span className="text-text-secondary">
                      {ticket.category}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-text-primary">
                    {ticket.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={ticket.status} />
                    {ticket.approvalStatus && (
                      <StatusBadge status={ticket.approvalStatus} />
                    )}
                  </div>
                  <p className="text-xs text-text-secondary">
                    {PRIORITY_TEXT_MAP[ticket.priority] || ticket.priority} ·{" "}
                    {ticket.assignee}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      {/* Recent My Tickets Table Card — Desktop */}
      <Card className="hidden overflow-hidden rounded-surface border border-border bg-surface shadow-none lg:block">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-5">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-section-heading text-text-primary">
              Recent My Tickets
            </h2>
            <p className="text-body text-text-secondary">
              Updates on tickets you submitted.
            </p>
          </div>

          <Link
            to="/my-tickets"
            className="shrink-0 text-sm font-semibold text-primary hover:underline"
          >
            View all
          </Link>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="px-6 py-10 text-center text-sm text-text-secondary">
              Loading recent tickets...
            </div>
          ) : recentTickets.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-text-secondary">
              No tickets submitted yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-y border-border bg-background/60 hover:bg-background/60">
                  <TableHead className="px-6 text-xs font-medium text-text-secondary">
                    Ticket
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Title
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Priority
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Ticket Status
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Approval Status
                  </TableHead>
                  <TableHead className="text-xs font-medium text-text-secondary">
                    Assignee
                  </TableHead>
                  <TableHead className="px-6 text-right text-xs font-medium text-text-secondary">
                    Updated (WIB)
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {recentTickets.map((ticket) => {
                  const ticketLabel = ticket.ticketNumber || ticket.id;
                  return (
                    <TableRow
                      key={ticket.id}
                      className="border-b border-border transition-colors hover:bg-background/40"
                    >
                      <TableCell className="px-6 py-4">
                        <Link
                          to={`/tickets/${ticket.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {ticketLabel}
                        </Link>
                      </TableCell>
                      <TableCell className="py-4 font-medium text-text-primary">
                        {ticket.title}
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
                        {ticket.approvalStatus ? (
                          <StatusBadge status={ticket.approvalStatus} />
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="py-4 text-text-secondary">
                        {ticket.assignee}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right text-text-secondary">
                        {ticket.updatedAt}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Table Footer / Pagination */}
        {recentTickets.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
            <span>
              Showing 1–{recentTickets.length} of {stats.total}
            </span>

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
        )}
      </Card>

      {/* Bottom Action Cards (Desktop) */}
      <section className="hidden gap-4 md:grid-cols-2 lg:grid">
        {/* Card 1: Resolution to review */}
        <Card className="flex flex-col gap-2 rounded-surface border border-border bg-surface p-6 shadow-none">
          <h3 className="text-base font-semibold text-text-primary">
            Resolution to review
          </h3>
          <p className="text-body text-text-secondary">
            {resolvedTicket
              ? `${resolvedTicket.assignee} resolved ${resolvedTicket.ticketNumber || resolvedTicket.id}. Confirm or reopen the request after checking the result.`
              : "No resolved tickets waiting for your confirmation right now."}
          </p>
          {resolvedTicket && (
            <div className="pt-1">
              <Link
                to={`/tickets/${resolvedTicket.id}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                <span>
                  Review {resolvedTicket.ticketNumber || resolvedTicket.id}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </Card>

        {/* Card 2: Need a hand? */}
        <Card className="flex flex-col gap-2 rounded-surface border border-border bg-surface p-6 shadow-none">
          <h3 className="text-base font-semibold text-text-primary">
            Need a hand?
          </h3>
          <p className="text-body text-text-secondary">
            Start a request for hardware, access or other internal support.
          </p>
          <div className="pt-1">
            <Link
              to="/tickets/new"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>Create a ticket</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
