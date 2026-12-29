import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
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
import { StatusBanner } from "@/components/shared/StatusBanner";
import { apiFetch } from "@/services/api";
import { SupportTeamFormModal } from "./components/SupportTeamFormModal";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

function extractList(res) {
  if (Array.isArray(res)) return res;
  return res?.content || res?.items || res?.data || [];
}

function normalizeTeam(t) {
  const active =
    typeof t.isActive === "boolean"
      ? t.isActive
      : typeof t.active === "boolean"
        ? t.active
        : String(t.status || "ACTIVE").toUpperCase() === "ACTIVE";

  return {
    id: t.id,
    code: t.code || "",
    name: t.name || "—",
    description: t.description || "—",
    memberCount:
      typeof t.memberCount === "number"
        ? t.memberCount
        : Array.isArray(t.members)
          ? t.members.length
          : 0,
    active,
  };
}

export function SupportTeamsPage() {
  const [teams, setTeams] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState(null);

  const fetchTeams = useCallback(async () => {
    try {
      const res = await apiFetch("/api/support-teams");
      const list = extractList(res);

      const withCounts = await Promise.all(
        list.map(async (t) => {
          const team = normalizeTeam(t);
          if (team.memberCount === 0) {
            const membersRes = await apiFetch(
              `/api/support-team-members?supportTeamId=${team.id}`,
            ).catch(() => []);
            team.memberCount = extractList(membersRes).length;
          }
          return team;
        }),
      );

      setTeams(withCounts);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load support teams.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await apiFetch("/api/support-teams");
        if (cancelled) return;
        const list = extractList(res);

        const withCounts = await Promise.all(
          list.map(async (t) => {
            const team = normalizeTeam(t);
            if (team.memberCount === 0) {
              const membersRes = await apiFetch(
                `/api/support-team-members?supportTeamId=${team.id}`,
              ).catch(() => []);
              team.memberCount = extractList(membersRes).length;
            }
            return team;
          }),
        );

        if (!cancelled) {
          setTeams(withCounts);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load support teams.");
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

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return teams.filter((team) => {
      if (statusFilter === "ACTIVE" && !team.active) return false;
      if (statusFilter === "INACTIVE" && team.active) return false;
      if (
        q &&
        !String(team.name).toLowerCase().includes(q) &&
        !String(team.description).toLowerCase().includes(q) &&
        !String(team.code).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [teams, searchQuery, statusFilter]);

  const handleReset = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
  };

  const generateTeamCode = (name) =>
    String(name || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

  const handleCreateTeam = async (payload) => {
    setActionError("");
    setSuccessBanner(null);

    try {
      await apiFetch("/api/support-teams", {
        method: "POST",
        body: JSON.stringify({
          code: payload.code?.trim() || generateTeamCode(payload.name),
          name: payload.name,
          description: payload.description || "",
          active: payload.active ?? true,
        }),
      });

      await fetchTeams();
      setSuccessBanner({
        title: "Support team created",
        message: `${payload.name} has been added and is ready for routing configuration.`,
      });
      setCreateOpen(false);
    } catch (err) {
      setActionError(err?.message || "Failed to create support team.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading support teams...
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">Support Teams</h1>
          <p className="text-body text-text-secondary">
            Manage routing destinations and team membership.
          </p>
        </div>

        <AppButton
          variant="primary"
          onClick={() => setCreateOpen(true)}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Team</span>
        </AppButton>
      </div>

      {/* Success Banner */}
      {successBanner && (
        <div className="flex items-start gap-3 rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
          <Check
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="flex flex-col text-sm">
            <span className="font-semibold">{successBanner.title}</span>
            <span className="text-xs text-emerald-700">
              {successBanner.message}
            </span>
          </div>
        </div>
      )}

      {/* Filter Card */}
      <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none sm:flex-row sm:items-end">
        {/* Search */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label
            htmlFor="team-search-input"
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
              id="team-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search support teams"
              className="h-10 w-full rounded-control border border-border bg-surface pr-3.5 pl-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
            />
          </div>
        </div>

        {/* Team status */}
        <div className="flex w-full flex-col gap-1.5 sm:w-44">
          <label
            htmlFor="team-status-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Team status
          </label>
          <div className="relative">
            <select
              id="team-status-filter"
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

        {/* Reset */}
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
                  Team Name
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Description
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Members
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
              {filteredTeams.map((team) => (
                <TableRow
                  key={team.id}
                  className="border-b border-border transition-colors hover:bg-background/40"
                >
                  <TableCell className="px-6 py-4">
                    <Link
                      to={`/admin/support-teams/${team.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {team.name}
                    </Link>
                  </TableCell>
                  <TableCell className="py-4 text-text-secondary">
                    {team.description}
                  </TableCell>
                  <TableCell className="py-4 text-text-primary">
                    {team.memberCount}
                  </TableCell>
                  <TableCell className="py-4">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                        team.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600",
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          team.active ? "bg-emerald-600" : "bg-slate-500",
                        )}
                      />
                      {team.active ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <Link
                      to={`/admin/support-teams/${team.id}`}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      View Members
                    </Link>
                  </TableCell>
                </TableRow>
              ))}

              {filteredTeams.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    No matching support teams found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer / Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            {filteredTeams.length === 0
              ? "Showing 0 teams"
              : `Showing 1–${filteredTeams.length} of ${filteredTeams.length} ${
                  filteredTeams.length === 1 ? "team" : "teams"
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

      {/* Modal Create Support Team */}
      <SupportTeamFormModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreateTeam}
      />
    </div>
  );
}
