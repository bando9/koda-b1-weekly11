import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, Info, Plus } from "lucide-react";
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
import { ConfirmActionModal } from "@/components/shared/ConfirmActionModal";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { apiFetch } from "@/services/api";
import { SupportTeamFormModal } from "./components/SupportTeamFormModal";
import { AddTeamMemberModal } from "./components/AddTeamMemberModal";
import { TeamSummaryCard } from "./components/TeamSummaryCard";
import { cn } from "@/lib/utils";

const ROLE_LABELS = {
  SUPERVISOR: "Supervisor",
  AGENT: "Agent",
};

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
    active,
  };
}

function normalizeMember(m) {
  const isActive =
    typeof m.isActive === "boolean"
      ? m.isActive
      : typeof m.active === "boolean"
        ? m.active
        : String(m.status || "ACTIVE").toUpperCase() === "ACTIVE";

  return {
    id: m.id,
    userId: m.userId ?? m.user?.id ?? null,
    name:
      m.user?.fullName ||
      m.userFullName ||
      m.fullName ||
      m.name ||
      m.username ||
      "—",
    role: m.teamRole || m.role || "AGENT",
    status: isActive ? "ACTIVE" : "INACTIVE",
  };
}

export function SupportTeamDetailPage() {
  const { id } = useParams();

  const [team, setTeam] = useState(null);
  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [editTeamOpen, setEditTeamOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const fetchDetail = useCallback(async () => {
    try {
      const [teamRes, membersRes, usersRes] = await Promise.all([
        apiFetch(`/api/support-teams/${id}`),
        apiFetch(
          `/api/support-team-members?supportTeamId=${id}&activeOnly=false`,
        ),
        apiFetch("/api/users?page=0&size=100").catch(() => []),
      ]);

      setTeam(normalizeTeam(teamRes));
      setMembers(extractList(membersRes).map(normalizeMember));
      setAllUsers(extractList(usersRes));
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load support team details.");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [teamRes, membersRes, usersRes] = await Promise.all([
          apiFetch(`/api/support-teams/${id}`),
          apiFetch(
            `/api/support-team-members?supportTeamId=${id}&activeOnly=false`,
          ),
          apiFetch("/api/users?page=0&size=100").catch(() => []),
        ]);

        if (cancelled) return;
        setTeam(normalizeTeam(teamRes));
        setMembers(extractList(membersRes).map(normalizeMember));
        setAllUsers(extractList(usersRes));
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load support team details.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const eligibleUsers = useMemo(() => {
    const existingUserIds = new Set(members.map((m) => Number(m.userId)));

    return allUsers
      .filter((u) => {
        const isActive =
          typeof u.isActive === "boolean"
            ? u.isActive
            : typeof u.active === "boolean"
              ? u.active
              : String(u.status || "ACTIVE").toUpperCase() === "ACTIVE";
        if (!isActive) return false;
        if (existingUserIds.has(Number(u.id))) return false;

        const roles = Array.isArray(u.roles)
          ? u.roles.map((r) =>
              typeof r === "string" ? r : r?.code || r?.name || "",
            )
          : [];
        return roles.some((r) => r === "AGENT" || r === "SUPERVISOR");
      })
      .map((u) => {
        const roles = Array.isArray(u.roles)
          ? u.roles.map((r) =>
              typeof r === "string" ? r : r?.code || r?.name || "",
            )
          : [];
        const teamRole = roles.includes("SUPERVISOR") ? "SUPERVISOR" : "AGENT";

        return {
          id: u.id,
          name: u.fullName || u.name || u.username || "—",
          email: u.email || "",
          roleLabel: ROLE_LABELS[teamRole] || teamRole,
          teamRole,
        };
      });
  }, [allUsers, members]);

  const handleEditTeam = async (payload) => {
    if (!team) return;
    setIsSubmitting(true);
    setActionError("");

    try {
      await apiFetch(`/api/support-teams/${team.id}`, {
        method: "PUT",
        body: JSON.stringify({
          code: payload.code ?? team.code,
          name: payload.name,
          description: payload.description || "",
        }),
      });

      if (
        typeof payload.active === "boolean" &&
        payload.active !== team.active
      ) {
        const statusPath = payload.active ? "activate" : "deactivate";
        await apiFetch(`/api/support-teams/${team.id}/${statusPath}`, {
          method: "PATCH",
        });
      }

      await fetchDetail();
      setEditTeamOpen(false);
    } catch (err) {
      setActionError(err?.message || "Failed to update support team.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddMember = async (selectedUserId) => {
    if (!team || !selectedUserId) return;
    const selectedUser = eligibleUsers.find(
      (u) => Number(u.id) === Number(selectedUserId),
    );

    setIsSubmitting(true);
    setActionError("");

    try {
      await apiFetch("/api/support-team-members", {
        method: "POST",
        body: JSON.stringify({
          supportTeamId: Number(team.id),
          userId: Number(selectedUserId),
          teamRole: selectedUser?.teamRole || "AGENT",
        }),
      });

      await fetchDetail();
      setAddMemberOpen(false);
    } catch (err) {
      setActionError(err?.message || "Failed to add team member.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeactivateMember = async () => {
    if (!deactivateTarget) return;
    setIsSubmitting(true);
    setActionError("");

    try {
      await apiFetch(
        `/api/support-team-members/${deactivateTarget.id}/deactivate`,
        {
          method: "PATCH",
        },
      );
      await fetchDetail();
      setDeactivateTarget(null);
    } catch (err) {
      setActionError(err?.message || "Failed to deactivate member.");
      setDeactivateTarget(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleActivateMember = async (member) => {
    setIsSubmitting(true);
    setActionError("");

    try {
      await apiFetch(`/api/support-team-members/${member.id}/activate`, {
        method: "PATCH",
      });
      await fetchDetail();
    } catch (err) {
      setActionError(err?.message || "Failed to activate member.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading support team details...
      </div>
    );
  }

  if (!team) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          to="/admin/support-teams"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Teams</span>
        </Link>
        <StatusBanner variant="error" className="flex w-full">
          {error || "Support team not found."}
        </StatusBanner>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Back Link */}
      <div>
        <Link
          to="/admin/support-teams"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Teams</span>
        </Link>
      </div>

      {(error || actionError) && (
        <StatusBanner variant="error" className="flex w-full">
          {error || actionError}
        </StatusBanner>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">{team.name}</h1>
          <p className="text-body text-text-secondary">{team.description}</p>
        </div>

        <AppButton
          variant="secondary"
          disabled={isSubmitting}
          onClick={() => setEditTeamOpen(true)}
          className="w-full sm:w-auto"
        >
          Edit Team
        </AppButton>
      </div>

      {/* Team Summary Card */}
      <TeamSummaryCard team={team} members={members} />

      {/* Members Section Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-section-heading text-text-primary">Members</h2>
          <p className="text-xs text-text-secondary">
            Manage which users can access this team.
          </p>
        </div>

        <AppButton
          variant="primary"
          disabled={isSubmitting}
          onClick={() => setAddMemberOpen(true)}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Member</span>
        </AppButton>
      </div>

      {/* Members Table Card */}
      <Card className="overflow-hidden rounded-surface border border-border bg-surface shadow-none">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Member
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Role
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Membership Status
                </TableHead>
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {members.map((member) => {
                const isActive = member.status === "ACTIVE";
                const initial = (member.name || "M").charAt(0).toUpperCase();

                return (
                  <TableRow
                    key={member.id}
                    className="border-b border-border transition-colors hover:bg-background/40"
                  >
                    <TableCell className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                          {initial}
                        </span>
                        <span className="font-semibold text-text-primary">
                          {member.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        {ROLE_LABELS[member.role] || member.role}
                      </span>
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
                      {isActive ? (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => setDeactivateTarget(member)}
                          className="text-sm font-semibold text-primary hover:underline disabled:opacity-50"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleActivateMember(member)}
                          className="text-sm font-semibold text-emerald-700 hover:underline disabled:opacity-50"
                        >
                          Activate
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}

              {members.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    No members assigned to this support team yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer / Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            {members.length === 0
              ? "Showing 0 members"
              : `Showing 1–${members.length} of ${members.length} ${
                  members.length === 1 ? "member" : "members"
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

      {/* Modal: Edit Support Team */}
      <SupportTeamFormModal
        key={team.id}
        open={editTeamOpen}
        onOpenChange={setEditTeamOpen}
        initialData={team}
        onSubmit={handleEditTeam}
      />

      {/* Modal: Add Team Member */}
      <AddTeamMemberModal
        open={addMemberOpen}
        onOpenChange={setAddMemberOpen}
        teamName={team.name}
        eligibleUsers={eligibleUsers}
        isLoading={isSubmitting}
        onConfirm={handleAddMember}
      />

      {/* Modal: Deactivate Membership */}
      <ConfirmActionModal
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
        title="Deactivate membership?"
        description={`The user will no longer receive new assignments for ${team.name}.`}
        cancelLabel="Cancel"
        confirmLabel={
          isSubmitting ? "Deactivating..." : "Deactivate Membership"
        }
        confirmVariant="primary"
        onConfirm={handleConfirmDeactivateMember}
      >
        <div className="flex items-start gap-3 rounded-control bg-amber-50 px-4 py-3 text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-0.5 text-xs">
            <span className="font-semibold">Ticket history stays intact</span>
            <span>Previous activity remains visible to authorized users.</span>
          </div>
        </div>
      </ConfirmActionModal>
    </div>
  );
}
