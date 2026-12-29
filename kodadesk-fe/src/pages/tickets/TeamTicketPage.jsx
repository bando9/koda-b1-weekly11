import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Search,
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
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { AssignAgentModal } from "@/components/shared/AssignAgentModal";
import { ticketApi } from "@/services/ticketApi";
import { formatDateTimeWIB } from "@/lib/dateFormat";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
  { label: "All", value: "ALL" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "On Hold", value: "PENDING" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Unassigned", value: "UNASSIGNED" },
];

function normalizeTicket(t) {
  return {
    id: t.id,
    ticketNumber: t.ticketNumber || String(t.id),
    version: t.version,
    title: t.title,
    category: t.category?.name || t.category || "—",
    supportTeam: t.supportTeam?.name || t.supportTeam || "—",
    supportTeamId: t.supportTeam?.id ?? t.supportTeamId ?? null,
    priority: t.priority,
    status: t.status,
    approvalStatus: t.approvalStatus || "NOT_REQUIRED",
    assignee:
      t.assignee?.fullName || t.assignee?.name || t.assignee || "Unassigned",
    createdAt: formatDateTimeWIB(t.createdAt),
  };
}

export function TeamTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [activeTab, setActiveTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [assignTarget, setAssignTarget] = useState(null);

  const fetchTickets = useCallback(async () => {
    try {
      const res = await ticketApi.getTeamTickets({ page: 1, size: 50 });
      const list = Array.isArray(res) ? res : res?.content || res?.items || [];
      setTickets(list.map(normalizeTicket));
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load team tickets.");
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
        const list = Array.isArray(res)
          ? res
          : res?.content || res?.items || [];
        setTickets(list.map(normalizeTicket));
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load team tickets.");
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

  const categoryOptions = useMemo(() => {
    const unique = Array.from(
      new Set(tickets.map((t) => t.category).filter((c) => c && c !== "—")),
    );
    return [
      { label: "Category", value: "ALL" },
      ...unique.map((cat) => ({ label: cat, value: cat })),
    ];
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tickets.filter((ticket) => {
      if (activeTab === "UNASSIGNED") {
        if (ticket.assignee !== "Unassigned") return false;
      } else if (activeTab !== "ALL" && ticket.status !== activeTab) {
        return false;
      }

      if (categoryFilter !== "ALL" && ticket.category !== categoryFilter) {
        return false;
      }

      if (
        query &&
        !String(ticket.ticketNumber).toLowerCase().includes(query) &&
        !String(ticket.title || "")
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }

      return true;
    });
  }, [tickets, activeTab, searchQuery, categoryFilter]);

  const handleConfirmAssign = async (agentUserId) => {
    if (!assignTarget) return;
    setActionError("");
    try {
      await ticketApi.assignTicket(assignTarget.id, {
        agentUserId,
        version: assignTarget.version,
      });
      await fetchTickets();
      setAssignTarget(null);
    } catch (err) {
      if (err?.status === 409) {
        setActionError(
          "Ticket was updated by another user. Latest data has been refreshed.",
        );
        await fetchTickets();
        setAssignTarget(null);
      } else {
        setActionError(err?.message || "Failed to assign agent.");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading team tickets...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {(error || actionError) && (
        <StatusBanner variant="error" className="flex w-full">
          {error || actionError}
        </StatusBanner>
      )}

      {/* Header */}
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
          IT SUPPORT / TEAM QUEUE
        </span>
        <h1 className="text-page-heading text-text-primary">Team Tickets</h1>
        <p className="text-body text-text-secondary">
          Review ticket status and assign eligible members of your support team.
        </p>
      </div>

      {/* Filter Card */}
      <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-4 shadow-none">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ticket number or title..."
              className="h-10 w-full rounded-control border border-border bg-surface pr-3.5 pl-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-10 appearance-none rounded-control border border-border bg-surface pr-8 pl-3.5 text-sm font-medium text-text-primary outline-none transition-colors hover:bg-background focus:border-primary"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCategoryFilter("ALL");
                setActiveTab("ALL");
              }}
              className="flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-3.5 text-sm font-medium text-text-primary transition-colors hover:bg-background"
            >
              <ListFilter className="h-4 w-4 text-text-secondary" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                className={cn(
                  "shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-soft text-primary"
                    : "text-text-secondary hover:bg-background hover:text-text-primary",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Table Card */}
      <Card className="overflow-hidden rounded-surface border border-border bg-surface shadow-none">
        <div className="overflow-x-auto">
          {filteredTickets.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-text-secondary">
              No tickets match your current filters.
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
                {filteredTickets.map((ticket) => {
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
        {filteredTickets.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
            <span>
              Showing 1–{filteredTickets.length} of {filteredTickets.length}{" "}
              tickets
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
        )}
      </Card>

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
