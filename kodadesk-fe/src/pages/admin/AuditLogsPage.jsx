import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AuditLogsFilterCard } from "./components/AuditLogsFilterCard";

const ACTION_OPTIONS = [
  { label: "All actions", value: "ALL" },
  { label: "Approval Approved", value: "Approval Approved" },
  { label: "Approval Rejected", value: "Approval Rejected" },
  { label: "Ticket Assigned", value: "Ticket Assigned" },
  { label: "Ticket Status Changed", value: "Ticket Status Changed" },
  { label: "Report Export Requested", value: "Report Export Requested" },
];

const ENTITY_OPTIONS = [
  { label: "All entities", value: "ALL" },
  { label: "REPORT", value: "REPORT" },
  { label: "TICKET", value: "TICKET" },
  { label: "TICKET_APPROVAL", value: "TICKET_APPROVAL" },
];

const ACTOR_OPTIONS = [
  { label: "All actors", value: "ALL" },
  { label: "Maya", value: "Maya" },
  { label: "Bayu", value: "Bayu" },
  { label: "Dimas", value: "Dimas" },
];

const DATE_RANGE_OPTIONS = [
  { label: "Any date", value: "ALL" },
  { label: "Today", value: "TODAY" },
  { label: "Last 7 days", value: "7D" },
  { label: "Last 30 days", value: "30D" },
];

// Mock data sementara sesuai screenshot adm-audit-logs.png
// Nanti tinggal diganti fetch GET /api/admin/audit-logs
const MOCK_AUDIT_LOGS = [
  {
    id: "AL-0045",
    actor: "Maya",
    action: "Report Export Requested",
    entityType: "REPORT",
    entityId: "TICKET",
    createdAt: "22 Dec 2026, 10:15 WIB",
  },
  {
    id: "AL-0044",
    actor: "Bayu",
    action: "Ticket Status Changed",
    entityType: "TICKET",
    entityId: "502",
    createdAt: "22 Dec 2026, 10:00 WIB",
  },
  {
    id: "AL-0043",
    actor: "Dimas",
    action: "Approval Rejected",
    entityType: "TICKET_APPROVAL",
    entityId: "2",
    createdAt: "22 Dec 2026, 09:20 WIB",
  },
  {
    id: "AL-0042",
    actor: "Dimas",
    action: "Ticket Assigned",
    entityType: "TICKET",
    entityId: "502",
    createdAt: "22 Dec 2026, 09:15 WIB",
  },
  {
    id: "AL-0041",
    actor: "Dimas",
    action: "Approval Approved",
    entityType: "TICKET_APPROVAL",
    entityId: "1",
    createdAt: "22 Dec 2026, 09:10 WIB",
  },
];

export function AuditLogsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [actorFilter, setActorFilter] = useState("ALL");
  const [dateRangeFilter, setDateRangeFilter] = useState("ALL");

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return MOCK_AUDIT_LOGS.filter((log) => {
      if (actionFilter !== "ALL" && log.action !== actionFilter) {
        return false;
      }
      if (entityFilter !== "ALL" && log.entityType !== entityFilter) {
        return false;
      }
      if (actorFilter !== "ALL" && log.actor !== actorFilter) {
        return false;
      }
      if (
        q &&
        !log.id.toLowerCase().includes(q) &&
        !log.actor.toLowerCase().includes(q) &&
        !log.action.toLowerCase().includes(q) &&
        !log.entityType.toLowerCase().includes(q) &&
        !log.entityId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [searchQuery, actionFilter, entityFilter, actorFilter]);

  const handleReset = () => {
    setSearchQuery("");
    setActionFilter("ALL");
    setEntityFilter("ALL");
    setActorFilter("ALL");
    setDateRangeFilter("ALL");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
          System Activity
        </span>
        <h1 className="text-page-heading text-text-primary">Audit Logs</h1>
        <p className="text-body text-text-secondary">
          Review read-only system events in chronological order.
        </p>
      </div>

      {/* Filter Bar */}
      <AuditLogsFilterCard
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        actionFilter={actionFilter}
        onActionChange={setActionFilter}
        entityFilter={entityFilter}
        onEntityChange={setEntityFilter}
        actorFilter={actorFilter}
        onActorChange={setActorFilter}
        dateRangeFilter={dateRangeFilter}
        onDateRangeChange={setDateRangeFilter}
        actionOptions={ACTION_OPTIONS}
        entityOptions={ENTITY_OPTIONS}
        actorOptions={ACTOR_OPTIONS}
        dateRangeOptions={DATE_RANGE_OPTIONS}
        onReset={handleReset}
      />

      {/* Section Heading */}
      <div className="flex flex-col gap-0.5">
        <h2 className="text-section-heading text-text-primary">
          System events
        </h2>
        <p className="text-xs text-text-secondary">
          Latest first · Timestamps shown in WIB (UTC+7).
        </p>
      </div>

      {/* Table Card */}
      <Card className="overflow-hidden rounded-surface border border-border bg-surface shadow-none">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Record ID
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Actor
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Action
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Entity Type
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Entity ID
                </TableHead>
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Created At ↓
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow
                  key={log.id}
                  className="border-b border-border transition-colors hover:bg-background/40"
                >
                  <TableCell className="px-6 py-4 font-semibold text-text-primary">
                    {log.id}
                  </TableCell>
                  <TableCell className="py-4 text-text-secondary">
                    {log.actor}
                  </TableCell>
                  <TableCell className="py-4 text-text-primary">
                    {log.action}
                  </TableCell>
                  <TableCell className="py-4 text-text-secondary">
                    {log.entityType}
                  </TableCell>
                  <TableCell className="py-4 text-text-secondary">
                    {log.entityId}
                  </TableCell>
                  <TableCell className="px-6 py-4 text-text-secondary">
                    {log.createdAt}
                  </TableCell>
                </TableRow>
              ))}

              {filteredLogs.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    No matching audit events found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer / Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            {filteredLogs.length === 0
              ? "Showing 0 events"
              : `Showing 1–${filteredLogs.length} of ${filteredLogs.length} ${
                  filteredLogs.length === 1 ? "event" : "events"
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
