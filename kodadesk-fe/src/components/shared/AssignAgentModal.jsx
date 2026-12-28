import { useState } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";
import { TicketPreviewBox } from "@/components/shared/TicketPreviewBox";
import { cn } from "@/lib/utils";

const DEFAULT_AGENTS = [
  { id: "bayu", name: "Bayu", team: "IT Support", role: "Agent", active: true },
];

export function AssignAgentModal({
  open,
  onOpenChange,
  ticketId,
  ticketTitle = "",
  supportTeam = "IT Support",
  currentAssignee = "Unassigned",
  agents = DEFAULT_AGENTS,
  isLoading = false,
  onConfirm,
}) {
  const isReassign = Boolean(
    currentAssignee && currentAssignee !== "Unassigned",
  );
  const [selectedAgent, setSelectedAgent] = useState(
    isReassign ? currentAssignee : "",
  );

  const hasOtherAgents = agents.some((a) => a.name !== currentAssignee);
  const isSubmitDisabled =
    !selectedAgent || (isReassign && selectedAgent === currentAssignee);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setSelectedAgent(isReassign ? currentAssignee : "");
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitDisabled) return;
    onConfirm?.(selectedAgent);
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

            <div className="flex flex-col gap-2">
              {agents.map((agent) => {
                const isSelected = selectedAgent === agent.name;
                const initial = agent.name.charAt(0).toUpperCase();

                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedAgent(agent.name)}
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
                          {agent.team} · {agent.role || "Agent"}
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

            {isReassign && !hasOtherAgents && (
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
