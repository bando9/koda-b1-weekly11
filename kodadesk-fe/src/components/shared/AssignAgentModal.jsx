import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";
import { TicketPreviewBox } from "@/components/shared/TicketPreviewBox";
import { supportTeamApi } from "@/services/supportTeamApi";
import { cn } from "@/lib/utils";

export function AssignAgentModal({
  open,
  onOpenChange,
  ticketId,
  ticketTitle = "",
  supportTeam = "IT Support",
  supportTeamId = null,
  currentAssignee = "Unassigned",
  isLoading = false,
  onConfirm,
}) {
  const isReassign = Boolean(
    currentAssignee && currentAssignee !== "Unassigned",
  );

  const [agents, setAgents] = useState([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState("");

  useEffect(() => {
    if (!open || !supportTeamId) return;
    let cancelled = false;

    const loadAgents = async () => {
      setIsLoadingAgents(true);
      try {
        const res = await supportTeamApi.getMembersByTeam(supportTeamId);
        if (cancelled) return;

        const list = Array.isArray(res) ? res : res?.content || res?.data || [];
        setAgents(
          list
            .filter((m) => m.active !== false)
            .map((m) => ({
              id: m.user?.id ?? m.userId ?? m.id,
              name:
                m.user?.fullName ||
                m.fullName ||
                m.userName ||
                m.username ||
                "Agent",
              team: m.supportTeam?.name || supportTeam,
              role: m.role || "Agent",
              active: m.active !== false,
            })),
        );
      } catch {
        if (!cancelled) setAgents([]);
      } finally {
        if (!cancelled) setIsLoadingAgents(false);
      }
    };

    loadAgents();
    return () => {
      cancelled = true;
    };
  }, [open, supportTeamId, supportTeam]);

  const safeAgents = Array.isArray(agents) ? agents : [];
  const hasOtherAgents = safeAgents.some((a) => a.name !== currentAssignee);
  const isSubmitDisabled =
    !selectedAgentId ||
    isLoadingAgents ||
    safeAgents.find((a) => a.id === selectedAgentId)?.name === currentAssignee;

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) setSelectedAgentId("");
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitDisabled) return;
    onConfirm?.(selectedAgentId);
    handleOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-115 gap-0 rounded-surface border border-border bg-surface p-6 shadow-lg"
      >
        <form onSubmit={handleSubmit} className="flex flex-col">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="text-section-heading font-semibold text-text-primary">
              {isReassign ? "Reassign Agent" : "Assign Agent"}
            </DialogTitle>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              aria-label="Close dialog"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-primary transition-colors hover:bg-primary-soft"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <DialogDescription className="mt-2.5 text-body leading-relaxed text-text-secondary">
            Only active agents in {supportTeam} are eligible. Assignment does
            not change ticket status.
          </DialogDescription>

          {/* Ticket Preview Box */}
          <div className="mt-4">
            <TicketPreviewBox
              id={ticketId}
              title={ticketTitle || `Ticket ${ticketId}`}
              meta={`Current assignee: ${currentAssignee}`}
            />
          </div>

          {/* Eligible Agent Radio List */}
          <div className="mt-5 flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-primary">
              Eligible Agent *
            </span>

            {isLoadingAgents ? (
              <div className="rounded-control border border-border bg-background/40 px-4 py-5 text-center text-xs text-text-secondary">
                Loading eligible agents...
              </div>
            ) : safeAgents.length === 0 ? (
              <div className="rounded-control border border-border bg-background/40 px-4 py-5 text-center text-xs text-text-secondary">
                No eligible agents found in {supportTeam}.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {safeAgents.map((agent) => {
                  const isSelected = selectedAgentId === agent.id;
                  const initial = (agent.name || "A").charAt(0).toUpperCase();

                  return (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => setSelectedAgentId(agent.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-control border px-3.5 py-3 text-left transition-colors",
                        isSelected
                          ? "border-primary bg-primary-soft/50"
                          : "border-border bg-surface hover:bg-background/60",
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
                          {initial}
                        </span>
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-text-primary">
                            {agent.name}
                          </span>
                          <span className="text-xs text-text-secondary">
                            {agent.team || supportTeam} ·{" "}
                            {agent.role || "Agent"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {agent.active !== false && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                            Active
                          </span>
                        )}
                        <span
                          className={cn(
                            "flex h-4 w-4 items-center justify-center rounded-full border",
                            isSelected ? "border-primary" : "border-border",
                          )}
                        >
                          {isSelected && (
                            <span className="h-2 w-2 rounded-full bg-primary" />
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {isReassign &&
              !isLoadingAgents &&
              safeAgents.length > 0 &&
              !hasOtherAgents && (
                <p className="mt-1 text-xs text-text-secondary">
                  No other eligible agents are available in {supportTeam}.
                </p>
              )}
          </div>

          {/* Footer Buttons */}
          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <AppButton
              type="button"
              variant="secondary"
              disabled={isLoading}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </AppButton>
            <AppButton
              type="submit"
              variant="primary"
              disabled={isSubmitDisabled}
              isLoading={isLoading}
            >
              {isReassign ? "Reassign Agent" : "Assign Agent"}
            </AppButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
