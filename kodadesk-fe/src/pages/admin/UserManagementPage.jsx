import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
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
import { cn } from "@/lib/utils";

const ROLE_OPTIONS = [
  { label: "All roles", value: "ALL" },
  { label: "Requester", value: "REQUESTER" },
  { label: "Agent", value: "AGENT" },
  { label: "Supervisor", value: "SUPERVISOR" },
  { label: "Admin", value: "ADMIN" },
];

const STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

const ROLE_LABEL_MAP = {
  REQUESTER: "Requester",
  AGENT: "Agent",
  SUPERVISOR: "Supervisor",
  ADMIN: "Admin",
};

function normalizeUser(u) {
  const isActive =
    typeof u.isActive === "boolean"
      ? u.isActive
      : typeof u.active === "boolean"
        ? u.active
        : String(u.status || "ACTIVE").toUpperCase() === "ACTIVE";

  const roles = Array.isArray(u.roles)
    ? u.roles.map((r) => (typeof r === "string" ? r : r?.code || r?.name || ""))
    : [];

  return {
    id: u.id,
    fullName: u.fullName || u.name || u.username || "—",
    username: u.username || "—",
    employeeNo: u.employeeNumber || u.employeeNo || "—",
    email: u.email || "—",
    roles: roles.filter(Boolean),
    status: isActive ? "ACTIVE" : "INACTIVE",
  };
}

export function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      try {
        const res = await apiFetch("/api/users?page=0&size=100");
        if (cancelled) return;

        const list = Array.isArray(res)
          ? res
          : res?.content || res?.items || res?.data || [];

        setUsers(list.map(normalizeUser));
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load users.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadUsers();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return users.filter((user) => {
      if (roleFilter !== "ALL" && !user.roles.includes(roleFilter)) {
        return false;
      }
      if (statusFilter !== "ALL" && user.status !== statusFilter) {
        return false;
      }
      if (
        q &&
        !String(user.fullName).toLowerCase().includes(q) &&
        !String(user.username).toLowerCase().includes(q) &&
        !String(user.email).toLowerCase().includes(q) &&
        !String(user.employeeNo).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleReset = () => {
    setSearchQuery("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading users...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-page-heading text-text-primary">User Management</h1>
        <p className="text-body text-text-secondary">
          Manage employee accounts and role access.
        </p>
      </div>

      {/* Filter Card */}
      <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none lg:flex-row lg:items-end">
        {/* Search */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label
            htmlFor="user-search-input"
            className="text-xs font-semibold text-text-primary"
          >
            Search
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <input
              id="user-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, username, or email"
              className="h-10 w-full rounded-control border border-border bg-surface pr-3.5 pl-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
            />
          </div>
        </div>

        {/* Role Filter */}
        <div className="flex w-full flex-col gap-1.5 sm:w-44">
          <label
            htmlFor="user-role-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Role
          </label>
          <div className="relative">
            <select
              id="user-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {ROLE_OPTIONS.map((opt) => (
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

        {/* Account Status Filter */}
        <div className="flex w-full flex-col gap-1.5 sm:w-44">
          <label
            htmlFor="user-status-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Account status
          </label>
          <div className="relative">
            <select
              id="user-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {STATUS_OPTIONS.map((opt) => (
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

        {/* Reset Button */}
        <button
          type="button"
          onClick={handleReset}
          className="h-10 shrink-0 px-3 text-sm font-semibold text-primary hover:underline"
        >
          Reset
        </button>
      </Card>

      {/* Table Card */}
      <Card className="overflow-hidden rounded-surface border border-border bg-surface shadow-none">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Name
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Username
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Employee No.
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Email
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Roles
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Status
                </TableHead>
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredUsers.map((user) => {
                const isActive = user.status === "ACTIVE";
                const initial = (user.fullName || "U").charAt(0).toUpperCase();

                return (
                  <TableRow
                    key={user.id}
                    className="border-b border-border transition-colors hover:bg-background/40"
                  >
                    <TableCell className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                          {initial}
                        </span>
                        <span className="font-semibold text-text-primary">
                          {user.fullName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {user.username}
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {user.employeeNo}
                    </TableCell>
                    <TableCell className="py-4 text-text-secondary">
                      {user.email}
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            {ROLE_LABEL_MAP[role] || role}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                          isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600",
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            isActive ? "bg-emerald-600" : "bg-slate-500",
                          )}
                        />
                        {isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <Link
                        to={`/admin/users/${user.id}`}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        View detail
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}

              {filteredUsers.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    No matching users found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer / Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            Showing {filteredUsers.length === 0 ? 0 : 1}–{filteredUsers.length}{" "}
            of {filteredUsers.length} users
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
