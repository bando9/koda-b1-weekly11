import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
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
import { ticketApi } from "@/services/ticketApi";
import { approvalApi } from "@/services/approvalApi";
import { formatDateTimeWIB } from "@/lib/dateFormat";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
  { label: "Pending", value: "AWAITING_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "All", value: "ALL" },
];

const MOBILE_STATUS_TABS = [
  { label: "Pending", value: "AWAITING_APPROVAL" },
  { label: "All", value: "ALL" },
];

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

function normalizeApprovalStatus(status) {
  if (!status) return "NOT_REQUIRED";
  const upper = String(status).toUpperCase();
  if (upper === "PENDING") return "AWAITING_APPROVAL";
  return upper;
}

export function ApprovalRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("AWAITING_APPROVAL");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  useEffect(() => {
    let cancelled = false;

    const loadApprovals = async () => {
      try {
        const res = await ticketApi.getTeamTickets({ page: 1, size: 50 });
        if (cancelled) return;

        const ticketList = Array.isArray(res)
          ? res
          : res?.content || res?.items || [];

        const enriched = await Promise.all(
          ticketList.map(async (ticket) => {
            const approval = await approvalApi
              .getByTicketId(ticket.id)
              .catch(() => null);

            if (
              !approval &&
              (!ticket.approvalStatus ||
                ticket.approvalStatus === "NOT_REQUIRED")
            ) {
              return null;
            }

            const approvalStatus = normalizeApprovalStatus(
              approval?.status || ticket.approvalStatus,
            );

            if (approvalStatus === "NOT_REQUIRED") return null;

            return {
              id: ticket.id,
              ticketNumber: ticket.ticketNumber || String(ticket.id),
              title: ticket.title,
              requester:
                ticket.requester?.fullName ||
                ticket.requester?.name ||
                ticket.requester ||
                "—",
              category: ticket.category?.name || ticket.category || "—",
              supportTeam:
                ticket.supportTeam?.name || ticket.supportTeam || "—",
              priority: ticket.priority,
              assignee:
                ticket.assignee?.fullName ||
                ticket.assignee?.name ||
                ticket.assignee ||
                "Unassigned",
              approvalStatus,
              ticketStatus: ticket.status,
              requestedAt: formatDateTimeWIB(
                approval?.createdAt || ticket.createdAt,
              ),
              decidedBy:
                approval?.decidedBy?.fullName ||
                approval?.decidedByName ||
                approval?.approver?.fullName ||
                approval?.decidedBy ||
                null,
              decidedAt: approval?.decidedAt
                ? formatDateTimeWIB(approval.decidedAt)
                : null,
            };
          }),
        );

        if (!cancelled) {
          setRequests(enriched.filter(Boolean));
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load approval requests.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadApprovals();
    return () => {
      cancelled = true;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    const unique = Array.from(
      new Set(requests.map((r) => r.category).filter(Boolean)),
    );
    return [
      { label: "Category", value: "ALL" },
      ...unique.map((cat) => ({ label: cat, value: cat })),
    ];
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return requests.filter((item) => {
      if (activeTab !== "ALL" && item.approvalStatus !== activeTab) {
        return false;
      }
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      if (
        query &&
        !String(item.ticketNumber).toLowerCase().includes(query) &&
        !String(item.title || "")
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [requests, activeTab, searchQuery, categoryFilter]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("ALL");
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading approval requests...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <span className="hidden text-xs font-semibold tracking-wider text-primary uppercase md:block">
          IT SUPPORT / APPROVAL QUEUE
        </span>
        <h1 className="text-page-heading text-text-primary">
          Approval Requests
        </h1>
        <p className="text-body text-text-secondary">
          <span className="md:hidden">Review requests for your team.</span>
          <span className="hidden md:inline">
            Review requests in your support team. Ticket and approval statuses
            are shown separately.
          </span>
        </p>
      </div>

      {/* Filter Tabs Mobile (Pending / All) */}
      <div className="flex items-center gap-2.5 md:hidden">
        {MOBILE_STATUS_TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                "rounded-control px-4 py-2 text-sm font-semibold transition-colors",
                isActive
                  ? "bg-primary text-white"
                  : "border border-border bg-surface text-text-primary hover:bg-background",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filter Card Desktop */}
      <Card className="hidden flex-col gap-4 rounded-surface border border-border bg-surface p-4 shadow-none md:flex">
        {/* Search & Dropdowns */}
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
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-3.5 text-sm font-medium text-text-primary transition-colors hover:bg-background"
            >
              <ListFilter className="h-4 w-4 text-text-secondary" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Status Tabs */}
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

      {/* Empty State / Content */}
      {filteredRequests.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 rounded-surface border border-border bg-surface px-6 py-16 text-center shadow-none">
          <h2 className="text-section-heading text-text-primary">
            {activeTab === "AWAITING_APPROVAL"
              ? "No pending requests"
              : "No matching requests"}
          </h2>
          <p className="text-body text-text-secondary">
            {activeTab === "AWAITING_APPROVAL"
              ? "There are no actionable requests for your team."
              : "Try adjusting your search or filter criteria."}
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab("ALL");
              handleResetFilters();
            }}
            className="mt-2 text-sm font-semibold text-primary hover:underline"
          >
            View All Requests
          </button>
        </Card>
      ) : (
        <>
          {/* Card List Mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredRequests.map((item) => (
              <Link
                key={item.id}
                to={`/approvals/${item.id}`}
                className="flex flex-col gap-2 rounded-surface border border-border bg-surface p-4 transition-colors hover:bg-background/40"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-primary">
                    {item.ticketNumber}
                  </span>
                  <span className="text-text-secondary">{item.category}</span>
                </div>

                <p className="text-sm font-semibold text-text-primary">
                  {item.title}
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={item.ticketStatus} />
                  <StatusBadge status={item.approvalStatus} />
                </div>

                <p className="text-xs text-text-secondary">
                  {PRIORITY_TEXT_MAP[item.priority] || item.priority} ·{" "}
                  {item.assignee}
                </p>
              </Link>
            ))}
          </div>

          {/* Table Card Desktop */}
          <Card className="hidden overflow-hidden rounded-surface border border-border bg-surface shadow-none md:block">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                    <TableHead className="px-6 text-xs font-medium text-text-secondary">
                      Ticket
                    </TableHead>
                    <TableHead className="text-xs font-medium text-text-secondary">
                      Requester
                    </TableHead>
                    <TableHead className="text-xs font-medium text-text-secondary">
                      Category / Team
                    </TableHead>
                    <TableHead className="text-xs font-medium text-text-secondary">
                      Approval status
                    </TableHead>
                    <TableHead className="text-xs font-medium text-text-secondary">
                      Ticket status
                    </TableHead>
                    <TableHead className="text-xs font-medium text-text-secondary">
                      Requested at
                    </TableHead>
                    <TableHead className="text-xs font-medium text-text-secondary">
                      Decision
                    </TableHead>
                    <TableHead className="px-6 text-xs font-medium text-text-secondary">
                      Action
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredRequests.map((item) => {
                    const isPending =
                      item.approvalStatus === "AWAITING_APPROVAL";

                    return (
                      <TableRow
                        key={item.id}
                        className="border-b border-border transition-colors hover:bg-background/40"
                      >
                        <TableCell className="px-6 py-4">
                          <div className="flex flex-col">
                            <Link
                              to={`/approvals/${item.id}`}
                              className="text-xs font-semibold text-primary hover:underline"
                            >
                              {item.ticketNumber}
                            </Link>
                            <span className="font-medium text-text-primary">
                              {item.title}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 text-text-secondary">
                          {item.requester}
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-text-primary">
                              {item.category}
                            </span>
                            <span className="text-xs text-text-secondary">
                              {item.supportTeam}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <StatusBadge status={item.approvalStatus} />
                        </TableCell>
                        <TableCell className="py-4">
                          <StatusBadge status={item.ticketStatus} />
                        </TableCell>
                        <TableCell className="py-4 text-text-secondary">
                          {item.requestedAt}
                        </TableCell>
                        <TableCell className="py-4">
                          {item.decidedBy ? (
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-text-primary">
                                {item.decidedBy}
                              </span>
                              <span className="text-xs text-text-secondary">
                                {item.decidedAt}
                              </span>
                            </div>
                          ) : (
                            <span className="text-text-secondary">—</span>
                          )}
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <Link
                            to={`/approvals/${item.id}`}
                            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                          >
                            <span>{isPending ? "Review" : "View"}</span>
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
              <span>
                Showing 1–{filteredRequests.length} of {filteredRequests.length}{" "}
                requests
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
        </>
      )}
    </div>
  );
}
