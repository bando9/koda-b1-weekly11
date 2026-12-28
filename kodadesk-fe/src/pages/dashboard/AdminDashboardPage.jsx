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

const STATS = [
  {
    label: "Total Users",
    mobileLabel: "Total Users",
    value: "04",
    icon: Users,
    mobileClassName: "",
  },
  {
    label: "Active Support Teams",
    mobileLabel: "Active Teams",
    value: "01",
    icon: Network,
    mobileClassName: "",
  },
  {
    label: "Active Categories",
    mobileLabel: "Active Categories",
    value: "03",
    icon: Layers,
    mobileClassName: "col-span-2 md:col-span-1",
  },
  {
    label: "Recent Audit Events",
    mobileLabel: "Recent Audit Events",
    value: "05",
    icon: History,
    mobileClassName: "hidden md:flex",
  },
];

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

// Mock data sementara sesuai screenshot adm-dashboard.png
// Nanti tinggal diganti fetch GET /api/admin/audit-logs?limit=4
const RECENT_AUDIT_EVENTS = [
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
];

export function AdminDashboardPage() {
  const { user } = useAuth();
  const displayName = user?.fullName || user?.name || user?.username || "Maya";

  return (
    <div className="flex flex-col gap-5 md:gap-6">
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
        {STATS.map((item) => {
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
                {RECENT_AUDIT_EVENTS.map((log) => (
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
          </div>
        </Card>
      </div>
    </div>
  );
}
