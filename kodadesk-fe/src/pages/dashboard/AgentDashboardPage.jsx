import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  PlayCircle,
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
import { AppButton } from "@/components/shared/AppButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { useAuth } from "@/contexts/AuthContext";
import { ticketApi } from "@/services/ticketApi";
import { formatDateTimeWIB } from "@/lib/dateFormat";

export function AgentDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const displayName = user?.fullName || user?.name || user?.username || "Agent";

  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        const res = await ticketApi.getAssignedTickets({ page: 0, size: 50 });
        if (cancelled) return;

        const list = Array.isArray(res) ? res : res?.content || [];
        setTickets(
          list.map((t) => ({
            ...t,
            category: t.category?.name || t.category || "—",
            supportTeam: t.supportTeam?.name || t.supportTeam || "—",
            assignee:
              t.assignee?.fullName ||
              t.assignee?.name ||
              t.assignee ||
              "Unassigned",
            updatedAt: formatDateTimeWIB(t.updatedAt),
          })),
        );
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load assigned tickets.");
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

  const totalAssigned = tickets.length;
  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter(
    (t) => t.status === "IN_PROGRESS",
  ).length;
  const resolvedCount = tickets.filter((t) => t.status === "RESOLVED").length;

  const formatStat = (value) =>
    isLoading ? "—" : String(value).padStart(2, "0");

  const stats = [
    {
      label: "My Assigned Tickets",
      mobileLabel: "Assigned Tickets",
      value: formatStat(totalAssigned),
      icon: Ticket,
    },
    {
      label: "Open",
      mobileLabel: "Open",
      value: formatStat(openCount),
      icon: Inbox,
    },
    {
      label: "In Progress",
      mobileLabel: "In Progress",
      value: formatStat(inProgressCount),
      icon: PlayCircle,
    },
    {
      label: "Resolved",
      mobileLabel: "Resolved",
      value: formatStat(resolvedCount),
      icon: CheckCircle2,
    },
  ];

  // Tiket terbaru untuk ditampilkan di tabel antrean (maks 5)
  const queueTickets = tickets.slice(0, 5);
  const firstTicket = queueTickets[0] || null;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

      {/* Header Mobile */}
      <div className="flex flex-col gap-1 md:hidden">
        <h1 className="text-page-heading text-text-primary">Dashboard</h1>
        <p className="text-body text-text-secondary">
          Welcome, {displayName}. Here&apos;s your assigned work.
        </p>
        <span className="mt-1 text-xs font-semibold tracking-wide text-primary uppercase">
          Agent Workspace
        </span>
      </div>

      {/* Header Desktop */}
      <div className="hidden flex-col gap-4 md:flex md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">
            Good morning, {displayName}.
          </h1>
          <p className="text-body text-text-secondary">
            See what&apos;s assigned to you and pick up where you left off.
          </p>
        </div>

        <AppButton
          variant="primary"
          onClick={() => navigate("/assigned-tickets")}
          className="w-auto"
        >
          View Assigned Tickets
        </AppButton>
      </div>

      {/* KPI Summary Cards (2 kolom di mobile/tablet, 4 kolom di desktop) */}
      <div className="grid grid-cols-2 gap-3.5 md:gap-4 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.label}
              className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-4 shadow-none md:p-5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-3xl font-bold tracking-tight text-text-primary">
                  {item.value}
                </span>
                <span className="text-xs font-medium text-text-secondary md:hidden">
                  {item.mobileLabel}
                </span>
                <span className="hidden text-xs font-medium text-text-secondary md:block">
                  {item.label}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Action Card Khusus Mobile: Assigned work */}
      <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-5 shadow-none md:hidden">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold text-text-primary">
            Assigned work
          </h2>
          <p className="text-xs text-text-secondary">
            {totalAssigned > 0
              ? `You have ${totalAssigned} assigned ticket(s) to review.`
              : "No tickets assigned to your account right now."}
          </p>
        </div>
        <div className="pt-1">
          <AppButton
            variant="primary"
            className="w-full"
            onClick={() => navigate("/assigned-tickets")}
          >
            My Assigned Tickets
          </AppButton>
        </div>
      </Card>

      {/* Assigned Ticket Queue Table (Desktop) */}
      <Card className="hidden overflow-hidden rounded-surface border border-border bg-surface shadow-none md:block">
        <div className="flex items-start justify-between gap-4 px-6 py-5">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-section-heading text-text-primary">
              Assigned ticket queue
            </h2>
            <p className="text-body text-text-secondary">
              Only tickets assigned to your account.
            </p>
          </div>

          <Link
            to="/assigned-tickets"
            className="shrink-0 text-sm font-semibold text-primary hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="px-6 py-10 text-center text-sm text-text-secondary">
              Loading assigned tickets...
            </div>
          ) : queueTickets.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-text-secondary">
              No tickets assigned to your account yet.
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
                {queueTickets.map((ticket) => {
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

        {/* Footer / Pagination */}
        {queueTickets.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
            <span>
              Showing 1–{queueTickets.length} of {totalAssigned}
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

      {/* Bottom Info Cards (Desktop) */}
      <div className="hidden grid-cols-1 gap-4 md:grid lg:grid-cols-2">
        <Card className="flex flex-col justify-between gap-4 rounded-surface border border-border bg-surface p-6 shadow-none">
          <div className="flex flex-col gap-1.5">
            <h3 className="text-section-heading text-text-primary">
              Queue context
            </h3>
            <p className="text-body leading-relaxed text-text-secondary">
              {firstTicket
                ? `Latest assigned ticket is ${firstTicket.ticketNumber || firstTicket.id}: ${firstTicket.title}.`
                : "There are no tickets currently assigned to your queue."}
            </p>
          </div>

          {firstTicket ? (
            <Link
              to={`/tickets/${firstTicket.id}`}
              className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>Open {firstTicket.ticketNumber || firstTicket.id}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              to="/assigned-tickets"
              className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>Go to assigned tickets</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </Card>

        <Card className="flex flex-col justify-between gap-4 rounded-surface border border-border bg-surface p-6 shadow-none">
          <div className="flex flex-col gap-1.5">
            <h3 className="text-section-heading text-text-primary">
              Your scope
            </h3>
            <p className="text-body leading-relaxed text-text-secondary">
              You only see tickets assigned to you. Internal notes are never
              shared with the requester.
            </p>
          </div>

          <Link
            to="/assigned-tickets"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <span>View assigned queue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </div>
    </div>
  );
}
