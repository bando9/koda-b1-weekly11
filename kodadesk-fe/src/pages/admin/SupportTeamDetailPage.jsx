import { useState } from "react";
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
import { SupportTeamFormModal } from "./components/SupportTeamFormModal";
import { AddTeamMemberModal } from "./components/AddTeamMemberModal";
import { TeamSummaryCard } from "./components/TeamSummaryCard";
import { cn } from "@/lib/utils";

const ROLE_LABELS = {
  SUPERVISOR: "Supervisor",
  AGENT: "Agent",
};

// Mock data sementara sesuai screenshot adm-team-detail-&-members.png
const MOCK_TEAMS_MAP = {
  "it-support": {
    id: "it-support",
    name: "IT Support",
    description: "Helpdesk for employee IT, hardware and access requests.",
    active: true,
    members: [
      {
        id: "dimas",
        name: "Dimas",
        role: "SUPERVISOR",
        status: "ACTIVE",
      },
      {
        id: "bayu",
        name: "Bayu",
        role: "AGENT",
        status: "ACTIVE",
      },
    ],
  },
};

export function SupportTeamDetailPage() {
  const { id } = useParams();
  const initialTeam = MOCK_TEAMS_MAP[id] || MOCK_TEAMS_MAP["it-support"];

  const [team, setTeam] = useState({
    id: initialTeam.id,
    name: initialTeam.name,
    description: initialTeam.description,
    active: initialTeam.active,
  });
  const [members, setMembers] = useState(initialTeam.members);

  const [editTeamOpen, setEditTeamOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const handleEditTeam = (payload) => {
    setTeam((prev) => ({
      ...prev,
      name: payload.name,
      description: payload.description,
      active: payload.active,
    }));
    setEditTeamOpen(false);
  };

  const handleConfirmDeactivateMember = () => {
    if (!deactivateTarget) return;
    setMembers((prev) =>
      prev.map((m) =>
        m.id === deactivateTarget.id ? { ...m, status: "INACTIVE" } : m,
      ),
    );
    setDeactivateTarget(null);
  };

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

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">{team.name}</h1>
          <p className="text-body text-text-secondary">{team.description}</p>
        </div>

        <AppButton
          variant="secondary"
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
                const initial = member.name.charAt(0).toUpperCase();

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
                          onClick={() => setDeactivateTarget(member)}
                          className="text-sm font-semibold text-primary hover:underline"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <span className="text-xs text-text-secondary">
                          Deactivated
                        </span>
                      )}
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
            Showing 1–{members.length} of {members.length}{" "}
            {members.length === 1 ? "member" : "members"}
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
        eligibleUsers={[]}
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
        confirmLabel="Deactivate Membership"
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
