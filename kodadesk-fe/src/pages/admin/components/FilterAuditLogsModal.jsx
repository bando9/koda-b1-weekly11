import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";

const DEFAULT_AUDIT_ACTIONS = [
  { label: "All Actions", value: "ALL" },
  { label: "Approval Approved", value: "APPROVAL_APPROVED" },
  { label: "Approval Rejected", value: "APPROVAL_REJECTED" },
  { label: "Ticket Created", value: "TICKET_CREATED" },
  { label: "Ticket Updated", value: "TICKET_UPDATED" },
  { label: "Ticket Assigned", value: "TICKET_ASSIGNED" },
  { label: "Role Updated", value: "ROLE_UPDATED" },
];

export function FilterAuditLogsModal({
  open,
  onOpenChange,
  initialAction = "ALL",
  actions = DEFAULT_AUDIT_ACTIONS,
  onApply,
}) {
  const [selectedAction, setSelectedAction] = useState(initialAction);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setSelectedAction(initialAction);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply?.(selectedAction);
    onOpenChange(false);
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
              Filter Audit Logs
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

          <DialogDescription className="mt-1.5 text-body text-text-secondary">
            Narrow the read-only event list by action.
          </DialogDescription>

          {/* Select Action */}
          <div className="mt-5 flex flex-col gap-1.5">
            <label
              htmlFor="audit-action-select"
              className="text-xs font-semibold text-text-primary"
            >
              Action
            </label>
            <div className="relative">
              <select
                id="audit-action-select"
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
              >
                {actions.map((action) => (
                  <option key={action.value} value={action.value}>
                    {action.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <AppButton
              type="button"
              variant="secondary"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </AppButton>
            <AppButton type="submit" variant="primary">
              Apply Filters
            </AppButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
