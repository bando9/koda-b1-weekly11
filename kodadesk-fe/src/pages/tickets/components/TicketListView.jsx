import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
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
import { AppButton } from "@/components/shared/AppButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TicketStateCard } from "@/components/shared/TicketStateCard";
import { cn } from "@/lib/utils";
import { formatDateTimeWIB } from "@/lib/dateFormat";

const STATUS_TABS = [
  { label: "All", value: "ALL" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "On Hold", value: "ON_HOLD" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const APPROVAL_OPTIONS = [
  { label: "All approval states", value: "ALL" },
  { label: "Not Required", value: "NOT_REQUIRED" },
  { label: "Awaiting Approval", value: "AWAITING_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

const PRIORITY_OPTIONS = [
  { label: "Any priority", value: "ALL" },
  { label: "High", value: "HIGH" },
  { label: "Medium", value: "MEDIUM" },
  { label: "Low", value: "LOW" },
];

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

export function TicketListView({
  title,
  subtitle,
  tableTitle,
  tableSubtitle,
  tickets = [],
  headerAction = null,
  onEmptyAction = null,
  dateLabel = "22 Dec 2026",
  showMobileFiltersButton = true,
}) {
  const [activeStatus, setActiveStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  // State khusus layar fullscreen Ticket Filters di mobile
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState("ALL");
  const [draftApproval, setDraftApproval] = useState("ALL");
  const [draftCategory, setDraftCategory] = useState("ALL");
  const [draftPriority, setDraftPriority] = useState("ALL");

  const categoryOptions = useMemo(() => {
    const unique = Array.from(
      new Set(
        tickets.map((t) => t.category?.name || t.category).filter(Boolean),
      ),
    );
    return [
      { label: "Any category", value: "ALL" },
      ...unique.map((cat) => ({ label: cat, value: cat })),
    ];
  }, [tickets]);

  const hasActiveFilters =
    activeStatus !== "ALL" ||
    searchQuery.trim() !== "" ||
    approvalFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    priorityFilter !== "ALL";

  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tickets.filter((ticket) => {
      if (activeStatus !== "ALL" && ticket.status !== activeStatus) {
        return false;
      }
      if (
        approvalFilter !== "ALL" &&
        ticket.approvalStatus !== approvalFilter
      ) {
        return false;
      }

      const categoryName = ticket.category?.name || ticket.category || "";
      if (categoryFilter !== "ALL" && categoryName !== categoryFilter) {
        return false;
      }

      if (priorityFilter !== "ALL" && ticket.priority !== priorityFilter) {
        return false;
      }

      const ticketIdentifier = String(
        ticket.ticketNumber || ticket.id || "",
      ).toLowerCase();
      if (
        query &&
        !ticketIdentifier.includes(query) &&
        !String(ticket.title || "")
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }

      return true;
    });
  }, [
    tickets,
    activeStatus,
    searchQuery,
    approvalFilter,
    categoryFilter,
    priorityFilter,
  ]);

  const handleClearFilters = () => {
    setActiveStatus("ALL");
    setSearchQuery("");
    setApprovalFilter("ALL");
    setCategoryFilter("ALL");
    setPriorityFilter("ALL");
  };

  const openMobileFilters = () => {
    setDraftStatus(activeStatus);
    setDraftApproval(approvalFilter);
    setDraftCategory(categoryFilter);
    setDraftPriority(priorityFilter);
    setMobileFilterOpen(true);
  };

  const applyMobileFilters = () => {
    setActiveStatus(draftStatus);
    setApprovalFilter(draftApproval);
    setCategoryFilter(draftCategory);
    setPriorityFilter(draftPriority);
    setMobileFilterOpen(false);
  };

  const clearMobileFilters = () => {
    setDraftStatus("ALL");
    setDraftApproval("ALL");
    setDraftCategory("ALL");
    setDraftPriority("ALL");
    handleClearFilters();
    setMobileFilterOpen(false);
  };
  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">{title}</h1>
          <p className="text-body text-text-secondary">{subtitle}</p>
        </div>

        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      {/* --- MOBILE SEARCH + FILTERS ROW --- */}
      {showMobileFiltersButton && (
        <div className="flex items-end gap-2.5 md:hidden">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label
              htmlFor="mobile-ticket-search"
              className="text-xs font-semibold text-text-primary"
            >
              Search
            </label>
            <input
              id="mobile-ticket-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ticket number or title"
              className="h-11 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
            />
          </div>

          <button
            type="button"
            onClick={openMobileFilters}
            className={cn(
              "flex h-11 shrink-0 items-center justify-center rounded-control border px-4 text-sm font-semibold transition-colors",
              hasActiveFilters
                ? "border-primary bg-primary-soft text-primary"
                : "border-border bg-surface text-text-primary hover:bg-background",
            )}
          >
            Filters
          </button>
        </div>
      )}

      {/* --- MOBILE FULLSCREEN TICKET FILTERS --- */}
      {mobileFilterOpen && (
        <div className="fixed inset-x-0 top-topbar bottom-0 z-30 flex flex-col gap-5 overflow-y-auto bg-background p-4 md:hidden">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(false)}
            className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{title}</span>
          </button>

          <div className="flex flex-col gap-1">
            <h2 className="text-page-heading text-text-primary">
              Ticket Filters
            </h2>
            <p className="text-body text-text-secondary">
              Narrow your results by status, category or priority.
            </p>
          </div>

          <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none">
            {/* Ticket Status */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mobile-filter-status"
                className="text-xs font-semibold text-text-primary"
              >
                Ticket Status
              </label>
              <div className="relative">
                <select
                  id="mobile-filter-status"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  className="h-11 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none focus:border-primary"
                >
                  {STATUS_TABS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value === "ALL" ? "All statuses" : opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Approval Status */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mobile-filter-approval"
                className="text-xs font-semibold text-text-primary"
              >
                Approval Status
              </label>
              <div className="relative">
                <select
                  id="mobile-filter-approval"
                  value={draftApproval}
                  onChange={(e) => setDraftApproval(e.target.value)}
                  className="h-11 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none focus:border-primary"
                >
                  {APPROVAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Category */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mobile-filter-category"
                className="text-xs font-semibold text-text-primary"
              >
                Category
              </label>
              <div className="relative">
                <select
                  id="mobile-filter-category"
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                  className="h-11 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none focus:border-primary"
                >
                  {categoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Priority */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mobile-filter-priority"
                className="text-xs font-semibold text-text-primary"
              >
                Priority
              </label>
              <div className="relative">
                <select
                  id="mobile-filter-priority"
                  value={draftPriority}
                  onChange={(e) => setDraftPriority(e.target.value)}
                  className="h-11 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none focus:border-primary"
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-2.5">
            <AppButton
              type="button"
              variant="primary"
              className="h-11 w-full"
              onClick={applyMobileFilters}
            >
              Apply Filters
            </AppButton>
            <AppButton
              type="button"
              variant="secondary"
              className="h-11 w-full"
              onClick={clearMobileFilters}
            >
              Clear Filters
            </AppButton>
          </div>
        </div>
      )}

      {/* --- DESKTOP FILTER CARD --- */}
      <Card className="hidden flex-col gap-4 rounded-surface border border-border bg-surface p-4 shadow-none md:flex">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {STATUS_TABS.map((tab) => {
            const isActive = activeStatus === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveStatus(tab.value)}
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

        {/* Search & Filter Controls */}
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
              placeholder="Search by ticket number or title"
              className="h-10 w-full rounded-control border border-border bg-surface pr-3.5 pl-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Approval Status Dropdown */}
            <div className="relative">
              <select
                aria-label="Filter by approval status"
                value={approvalFilter}
                onChange={(e) => setApprovalFilter(e.target.value)}
                className="h-10 appearance-none rounded-control border border-border bg-surface pr-8 pl-3.5 text-sm font-medium text-text-primary outline-none transition-colors hover:bg-background focus:border-primary"
              >
                {APPROVAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value === "ALL" ? "Approval status" : opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
            </div>

            {/* Priority Dropdown */}
            <div className="relative">
              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="h-10 appearance-none rounded-control border border-border bg-surface pr-8 pl-3.5 text-sm font-medium text-text-primary outline-none transition-colors hover:bg-background focus:border-primary"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value === "ALL" ? "Priority" : opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
            </div>

            {/* Filters / Clear Button */}
            <AppButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleClearFilters}
              className="h-10 px-3.5"
              title={hasActiveFilters ? "Clear active filters" : "Filters"}
            >
              <ListFilter className="h-4 w-4" aria-hidden="true" />
              <span>{hasActiveFilters ? "Clear" : "Filters"}</span>
            </AppButton>
          </div>
        </div>
      </Card>

      {/* --- MOBILE CARD LIST --- */}
      <div className="flex flex-col gap-3 md:hidden">
        {filteredTickets.length === 0 ? (
          <TicketStateCard
            state={hasActiveFilters ? "no-results" : "empty"}
            onAction={hasActiveFilters ? handleClearFilters : onEmptyAction}
          />
        ) : (
          filteredTickets.map((ticket) => {
            const ticketLabel = ticket.ticketNumber || ticket.id;
            const categoryLabel =
              ticket.category?.name || ticket.category || "—";
            const assigneeLabel =
              ticket.assignee?.fullName ||
              ticket.assignee?.name ||
              ticket.assignee ||
              "Unassigned";

            return (
              <Link
                key={ticket.id}
                to={`/tickets/${ticket.id}`}
                className="flex flex-col gap-2 rounded-surface border border-border bg-surface p-4 transition-colors hover:bg-background/40"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-primary">
                    {ticketLabel}
                  </span>
                  <span className="text-text-secondary">{categoryLabel}</span>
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
                  {assigneeLabel}
                </p>
              </Link>
            );
          })
        )}
      </div>

      {/* --- DESKTOP TICKETS TABLE CARD --- */}
      <Card className="hidden overflow-hidden rounded-surface border border-border bg-surface shadow-none md:block">
        <div className="flex flex-col gap-0.5 px-6 py-5">
          <h2 className="text-section-heading text-text-primary">
            {tableTitle}
          </h2>
          <p className="text-body text-text-secondary">{tableSubtitle}</p>
        </div>

        {filteredTickets.length === 0 ? (
          <div className="px-6 pb-6">
            <TicketStateCard
              state={hasActiveFilters ? "no-results" : "empty"}
              onAction={hasActiveFilters ? handleClearFilters : onEmptyAction}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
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
                  {filteredTickets.map((ticket) => {
                    const ticketLabel = ticket.ticketNumber || ticket.id;
                    const categoryLabel =
                      ticket.category?.name || ticket.category || "—";
                    const assigneeLabel =
                      ticket.assignee?.fullName ||
                      ticket.assignee?.name ||
                      ticket.assignee ||
                      "Unassigned";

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
                          {categoryLabel}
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
                          {assigneeLabel}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-right text-text-secondary">
                          {formatDateTimeWIB(ticket.updatedAt)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Table Footer / Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
              <span>
                Showing 1–{filteredTickets.length} of {filteredTickets.length} ·{" "}
                {dateLabel}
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
          </>
        )}
      </Card>
    </div>
  );
}
