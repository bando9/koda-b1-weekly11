import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { cn } from "@/lib/utils";

const ALL_ROLES = [
  { value: "REQUESTER", label: "Requester" },
  { value: "AGENT", label: "Agent" },
  { value: "SUPERVISOR", label: "Supervisor" },
  { value: "ADMIN", label: "Admin" },
];

export function AssignedRolesCard({
  selectedRoles,
  onToggleRole,
  isDirty,
  onCancel,
  onSave,
}) {
  const isSaveDisabled = !isDirty || selectedRoles.length === 0;

  return (
    <Card className="flex flex-col gap-5 rounded-surface border border-border bg-surface p-6 shadow-none">
      <div className="flex flex-col gap-1">
        <h2 className="text-section-heading text-text-primary">
          Assigned roles
        </h2>
        <p className="text-body text-text-secondary">
          A user can hold multiple roles. Changes affect account access.
        </p>
      </div>

      {/* Role Checkbox Cards */}
      <div className="flex flex-col gap-2.5">
        {ALL_ROLES.map((role) => {
          const isChecked = selectedRoles.includes(role.value);

          return (
            <button
              key={role.value}
              type="button"
              onClick={() => onToggleRole(role.value)}
              className={cn(
                "flex w-full items-center gap-3 rounded-control border px-4 py-3 text-left transition-colors",
                isChecked
                  ? "border-primary/25 bg-primary-soft/60"
                  : "border-border bg-surface hover:bg-background/60",
              )}
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition-colors",
                  isChecked
                    ? "border-slate-600 bg-slate-600 text-white"
                    : "border-slate-400 bg-surface",
                )}
              >
                {isChecked && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {role.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-2">
        <AppButton
          type="button"
          variant="secondary"
          disabled={!isDirty}
          onClick={onCancel}
        >
          Cancel
        </AppButton>
        <AppButton
          type="button"
          variant="primary"
          disabled={isSaveDisabled}
          onClick={onSave}
        >
          Save Roles
        </AppButton>
      </div>
    </Card>
  );
}
