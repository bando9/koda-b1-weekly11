import { useMemo, useState } from "react";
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
import { AssignAgentModal } from "@/components/shared/AssignAgentModal";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
  { label: "All", value: "ALL" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "On Hold", value: "ON_HOLD" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Unassigned", value: "UNASSIGNED" },
];

const CATEGORY_OPTIONS = [
  { label: "Category", value: "ALL" },
  { label: "Access Request", value: "Access Request" },
  { label: "Asset Request", value: "Asset Request" },
  { label: "Hardware Repair", value: "Hardware Repair" },
];

// Mock data sementara sesuai screenshot spv-team-tickets.png
const INITIAL_TEAM_TICKETS = [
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
    id: "KD-0503",
    title: "Permintaan laptop baru",
    category: "Asset Request",
    priority: "MEDIUM",
    status: "OPEN",
    approvalStatus: "REJECTED",
    assignee: "Unassigned",
    createdAt: "22 Dec, 09:05",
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

export function TeamTicketsPage() {
  const [tickets, setTickets] = useState(INITIAL_TEAM_TICKETS);
  const [activeTab, setActiveTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [assignTarget, setAssignTarget] = useState(null);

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
        !ticket.id.toLowerCase().includes(query) &&
        !ticket.title.toLowerCase().includes(query)
      ) {
        return false;
      }

      return true;
    });
  }, [tickets, activeTab, searchQuery, categoryFilter]);

  const handleConfirmAssign = (agentName) => {
    if (!assignTarget) return;
    setTickets((prev) =>
      prev.map((t) =>
        t.id === assignTarget.id ? { ...t, assignee: agentName } : t,
      ),
    );
    setAssignTarget(null);
  };

  return (
    <div className="flex flex-col gap-6">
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
              placeholder="Search team tickets..."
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
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            </div>

            <div className="flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-3.5 text-sm font-medium text-text-primary">
              <span>IT Support</span>
              <ChevronDown className="h-4 w-4 text-text-secondary" />
            </div>

            <div className="flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-3.5 text-sm font-medium text-text-primary">
              <span>Date range</span>
              <ChevronDown className="h-4 w-4 text-text-secondary" />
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
              <span>Filters</span>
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
      </Card>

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
