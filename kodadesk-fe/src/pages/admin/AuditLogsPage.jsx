import { useEffect, useMemo, useState } from "react";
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
import { StatusBanner } from "@/components/shared/StatusBanner";
import { apiFetch } from "@/services/api";
import { formatDateTimeWIB } from "@/lib/dateFormat";
import { AuditLogsFilterCard } from "./components/AuditLogsFilterCard";

const PAGE_SIZE = 10;

const DATE_RANGE_OPTIONS = [
  { label: "Any date", value: "ALL" },
  { label: "Today", value: "TODAY" },
  { label: "Last 7 days", value: "7D" },
  { label: "Last 30 days", value: "30D" },
];

function extractList(res) {
  if (Array.isArray(res)) return res;
  return res?.content || res?.items || res?.data || [];
}

function normalizeAuditLog(log) {
  return {
    id:
      log.recordId || (log.id ? `AL-${String(log.id).padStart(4, "0")}` : "—"),
    actor:
      log.actor?.fullName ||
      log.actorName ||
      log.actorUsername ||
      log.actor ||
      "System",
    action: log.action || log.eventType || "—",
    entityType: log.entityType || "—",
    entityId: log.entityId ?? "—",
    createdAt: formatDateTimeWIB(log.createdAt || log.timestamp),
  };
}

function computeFromInstant(dateRange) {
  if (dateRange === "ALL") return null;
  const now = new Date();

  if (dateRange === "TODAY") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return start.toISOString();
  }
  if (dateRange === "7D") {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  }
  if (dateRange === "30D") {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  }
  return null;
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(0); // 0-indexed sesuai @Min(0) backend
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [actorFilter, setActorFilter] = useState("ALL");
  const [dateRangeFilter, setDateRangeFilter] = useState("ALL");

  useEffect(() => {
    let cancelled = false;

    const loadLogs = async () => {
      try {
        const params = new URLSearchParams({
          page: String(page),
          size: String(PAGE_SIZE),
          sortBy: "createdAt",
          direction: "DESC",
        });

        const q = searchQuery.trim();
        if (q) params.set("keyword", q);
        if (actionFilter !== "ALL") params.set("action", actionFilter);
        if (entityFilter !== "ALL") params.set("entityType", entityFilter);

        const fromIso = computeFromInstant(dateRangeFilter);
        if (fromIso) params.set("from", fromIso);

        const res = await apiFetch(`/api/audit-logs?${params.toString()}`);
        if (cancelled) return;

        const list = extractList(res).map(normalizeAuditLog);

        setLogs(list);
        setTotalElements(
          typeof res?.totalElements === "number"
            ? res.totalElements
            : list.length,
        );
        setTotalPages(
          typeof res?.totalPages === "number" && res.totalPages > 0
            ? res.totalPages
            : 1,
        );
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load audit logs.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadLogs();

    return () => {
      cancelled = true;
    };
  }, [page, searchQuery, actionFilter, entityFilter, dateRangeFilter]);

  // Opsi dropdown dinamis dari data yang dimuat
  const actionOptions = useMemo(() => {
    const unique = new Set(
      logs.map((l) => l.action).filter((v) => v && v !== "—"),
    );
    if (actionFilter !== "ALL") unique.add(actionFilter);
    return [
      { label: "All actions", value: "ALL" },
      ...Array.from(unique).map((a) => ({ label: a, value: a })),
    ];
  }, [logs, actionFilter]);

  const entityOptions = useMemo(() => {
    const unique = new Set(
      logs.map((l) => l.entityType).filter((v) => v && v !== "—"),
    );
    if (entityFilter !== "ALL") unique.add(entityFilter);
    return [
      { label: "All entities", value: "ALL" },
      ...Array.from(unique).map((e) => ({ label: e, value: e })),
    ];
  }, [logs, entityFilter]);

  const actorOptions = useMemo(() => {
    const unique = new Set(
      logs.map((l) => l.actor).filter((v) => v && v !== "—"),
    );
    if (actorFilter !== "ALL") unique.add(actorFilter);
    return [
      { label: "All actors", value: "ALL" },
      ...Array.from(unique).map((a) => ({ label: a, value: a })),
    ];
  }, [logs, actorFilter]);

  // Filter actor dilakukan di client karena dropdown menyimpan nama (bukan actorId)
  const displayedLogs = useMemo(() => {
    if (actorFilter === "ALL") return logs;
    return logs.filter((log) => log.actor === actorFilter);
  }, [logs, actorFilter]);

  const handleReset = () => {
    setSearchQuery("");
    setActionFilter("ALL");
    setEntityFilter("ALL");
    setActorFilter("ALL");
    setDateRangeFilter("ALL");
    setPage(0);
  };

  const startIndex = displayedLogs.length === 0 ? 0 : page * PAGE_SIZE + 1;
  const endIndex = page * PAGE_SIZE + displayedLogs.length;

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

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
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(0);
        }}
        actionFilter={actionFilter}
        onActionChange={(val) => {
          setActionFilter(val);
          setPage(0);
        }}
        entityFilter={entityFilter}
        onEntityChange={(val) => {
          setEntityFilter(val);
          setPage(0);
        }}
        actorFilter={actorFilter}
        onActorChange={setActorFilter}
        dateRangeFilter={dateRangeFilter}
        onDateRangeChange={(val) => {
          setDateRangeFilter(val);
          setPage(0);
        }}
        actionOptions={actionOptions}
        entityOptions={entityOptions}
        actorOptions={actorOptions}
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
          {isLoading ? (
            <div className="px-6 py-12 text-center text-sm text-text-secondary">
              Loading audit logs...
            </div>
          ) : (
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
                {displayedLogs.map((log) => (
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

                {displayedLogs.length === 0 && (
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
          )}
        </div>

        {/* Footer / Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            {displayedLogs.length === 0
              ? "Showing 0 events"
              : `Showing ${startIndex}–${endIndex} of ${totalElements} ${
                  totalElements === 1 ? "event" : "events"
                }`}
          </span>
          <div className="flex items-center gap-3">
            <span>Rows: {PAGE_SIZE}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 0 || isLoading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                aria-label="Previous page"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-text-secondary disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary font-semibold text-white">
                {page + 1}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages || isLoading}
                onClick={() => setPage((p) => p + 1)}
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
