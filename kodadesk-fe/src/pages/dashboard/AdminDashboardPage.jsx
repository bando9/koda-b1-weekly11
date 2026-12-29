import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, History, Layers, Network, Users } from "lucide-react";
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
import { StatusBanner } from "@/components/shared/StatusBanner";
import { apiFetch } from "@/services/api";
import { formatDateTimeWIB } from "@/lib/dateFormat";

const SHORTCUTS = [
  {
    title: "Manage Users",
    description: "Accounts and roles",
    to: "/admin/users",
    icon: Users,
  },
  {
    title: "Manage Teams",
    description: "Team access and members",
    to: "/admin/support-teams",
    icon: Network,
  },
  {
    title: "Manage Categories",
    description: "Routing and approvals",
    to: "/admin/categories",
    icon: Layers,
  },
];

function extractList(res) {
  if (Array.isArray(res)) return res;
  return res?.content || res?.items || res?.data || [];
}

function extractTotal(res, fallbackList) {
  if (typeof res?.totalElements === "number") return res.totalElements;
  if (typeof res?.total === "number") return res.total;
  return fallbackList.length;
}

function normalizeAuditLogs(res) {
  const list = extractList(res);
  return list.slice(0, 5).map((log) => ({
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
  }));
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const displayName = user?.fullName || user?.name || user?.username || "Admin";

  const [statsData, setStatsData] = useState({
    totalUsers: 0,
    activeTeams: 0,
    activeCategories: 0,
    recentAuditEvents: 0,
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [usersRes, teamsRes, categoriesRes, auditRes] = await Promise.all(
          [
            apiFetch("/api/users?page=1&size=1").catch(() => null),
            apiFetch("/api/support-teams").catch(() => null),
            apiFetch("/api/categories").catch(() => null),
            apiFetch("/api/audit-logs?page=0&size=10").catch(() => null),
          ],
        );

        if (cancelled) return;

        const usersList = extractList(usersRes);
        const teamsList = extractList(teamsRes);
        const categoriesList = extractList(categoriesRes);
        const logsList = extractList(auditRes);

        const activeTeamsCount = teamsList.filter(
          (t) => t.active !== false && t.isActive !== false,
        ).length;
        const activeCategoriesCount = categoriesList.filter(
          (c) => c.active !== false && c.isActive !== false,
        ).length;

        setStatsData({
          totalUsers: extractTotal(usersRes, usersList),
          activeTeams: activeTeamsCount,
          activeCategories: activeCategoriesCount,
          recentAuditEvents: extractTotal(auditRes, logsList),
        });
        setAuditLogs(normalizeAuditLogs(auditRes));
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load system overview.");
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

  const formatStat = (value) => String(value).padStart(2, "0");

  const stats = [
    {
      label: "Total Users",
      mobileLabel: "Total Users",
      value: formatStat(statsData.totalUsers),
      icon: Users,
      mobileClassName: "",
    },
    {
      label: "Active Support Teams",
      mobileLabel: "Active Teams",
      value: formatStat(statsData.activeTeams),
      icon: Network,
      mobileClassName: "",
    },
    {
      label: "Active Categories",
      mobileLabel: "Active Categories",
      value: formatStat(statsData.activeCategories),
      icon: Layers,
      mobileClassName: "col-span-2 md:col-span-1",
    },
    {
      label: "Recent Audit Events",
      mobileLabel: "Recent Audit Events",
      value: formatStat(statsData.recentAuditEvents),
      icon: History,
      mobileClassName: "hidden md:flex",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading system overview...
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

      {/* Header Mobile */}
      <div className="flex flex-col gap-1 md:hidden">
        <h1 className="text-page-heading text-text-primary">Dashboard</h1>
        <p className="text-body text-text-secondary">
          Welcome, {displayName}. Here&apos;s your system overview.
        </p>
        <span className="mt-1 text-xs font-semibold tracking-wide text-primary uppercase">
          Administrator Workspace
        </span>
      </div>

      {/* Header Desktop */}
      <div className="hidden flex-col gap-1 md:flex">
        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
          Administrator Workspace
        </span>
        <h1 className="text-page-heading text-text-primary">System Overview</h1>
        <p className="text-body text-text-secondary">
          Monitor daily activity and manage KodaDesk administration.
        </p>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-3.5 md:gap-4 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.label}
              className={`flex flex-col gap-3 rounded-surface border border-border bg-surface p-4 shadow-none md:p-5 ${item.mobileClassName}`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-2xl font-bold tracking-tight text-text-primary">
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

      {/* Action Card Khusus Mobile: Administration */}
      <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-5 shadow-none md:hidden">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold text-text-primary">
            Administration
          </h2>
          <p className="text-xs text-text-secondary">
            Manage routing and review system activity.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-1">
          <AppButton asChild variant="primary" className="w-full">
            <Link to="/admin/categories">Categories</Link>
          </AppButton>
          <AppButton asChild variant="secondary" className="w-full">
            <Link to="/reports">Reports</Link>
          </AppButton>
        </div>
      </Card>

      {/* Administration Shortcuts (Desktop) */}
      <Card className="hidden flex-col gap-4 rounded-surface border border-border bg-surface p-6 shadow-none md:flex">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-section-heading text-text-primary">
            Administration shortcuts
          </h2>
          <p className="text-xs text-text-secondary">
            Manage common resources and access.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {SHORTCUTS.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <Link
                key={shortcut.title}
                to={shortcut.to}
                className="group flex items-center justify-between gap-3 rounded-control border border-border/60 bg-background/60 px-4 py-3.5 transition-colors hover:border-primary/30 hover:bg-primary-soft/50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-text-primary">
                      {shortcut.title}
                    </span>
                    <span className="text-xs text-text-secondary">
                      {shortcut.description}
                    </span>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </Card>

      {/* Recent Audit Activity (Desktop) */}
      <div className="hidden flex-col gap-4 md:flex">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-section-heading text-text-primary">
              Recent audit activity
            </h2>
            <p className="text-xs text-text-secondary">
              System events from the current authorized scope.
            </p>
          </div>

          <AppButton asChild variant="secondary" className="w-full sm:w-auto">
            <Link to="/admin/audit-logs">View Audit Logs</Link>
          </AppButton>
        </div>

        <Card className="overflow-hidden rounded-surface border border-border bg-surface shadow-none">
          <div className="overflow-x-auto">
            {auditLogs.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-text-secondary">
                No recent audit events found.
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
                  {auditLogs.map((log) => (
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
                </TableBody>
              </Table>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
