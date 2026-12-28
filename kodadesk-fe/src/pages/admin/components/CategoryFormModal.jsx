import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";
import { ToggleFieldCard } from "@/components/shared/ToggleFieldCard";

const DEFAULT_TEAMS = [
  { id: "it-support", name: "IT Support" },
  { id: "hr-ops", name: "HR Operations" },
  { id: "facilities", name: "Facilities" },
];

export function CategoryFormModal({
  open,
  onOpenChange,
  initialData = null,
  teams = DEFAULT_TEAMS,
  isLoading = false,
  onSubmit,
}) {
  const isEdit = Boolean(initialData);

  const [name, setName] = useState(initialData?.name || "");
  const [description, setDescription] = useState(
    initialData?.description || "",
  );
  const [supportTeam, setSupportTeam] = useState(
    initialData?.supportTeam || "",
  );
  const [requiresApproval, setRequiresApproval] = useState(
    initialData?.requiresApproval ?? false,
  );
  const [active, setActive] = useState(initialData?.active ?? true);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setName(initialData?.name || "");
      setDescription(initialData?.description || "");
      setSupportTeam(initialData?.supportTeam || "");
      setRequiresApproval(initialData?.requiresApproval ?? false);
      setActive(initialData?.active ?? true);
    }
    onOpenChange(nextOpen);
  };

  const isDirty = isEdit
    ? name.trim() !== (initialData?.name || "") ||
      description.trim() !== (initialData?.description || "") ||
      supportTeam !== (initialData?.supportTeam || "") ||
      requiresApproval !== Boolean(initialData?.requiresApproval) ||
      active !== (initialData?.active ?? true)
    : true;

  const isSubmitDisabled = !name.trim() || !supportTeam || (isEdit && !isDirty);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (isSubmitDisabled) return;

    onSubmit?.({
      ...(initialData?.id ? { id: initialData.id } : {}),
      name: name.trim(),
      description: description.trim(),
      supportTeam,
      requiresApproval,
      active,
    });
    handleOpenChange(false);
  };

  const titleText = isEdit
    ? `Edit Category · ${requiresApproval ? "Approval On" : "Approval Off"}`
    : "Create Category";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-115 gap-0 rounded-surface border border-border bg-surface p-6 shadow-lg"
      >
        <form onSubmit={handleFormSubmit} className="flex flex-col">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="text-section-heading font-semibold text-text-primary">
              {titleText}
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

          <DialogDescription className="mt-1.5 text-body leading-relaxed text-text-secondary">
            {isEdit
              ? "Changes affect new tickets only. Existing approvals remain unchanged."
              : "Configure a ticket category and its support team."}
          </DialogDescription>

          {/* Form Fields */}
          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cat-name-input"
                className="text-xs font-semibold text-text-primary"
              >
                Category Name *
              </label>
              <input
                id="cat-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter a category name"
                className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cat-desc-input"
                className="text-xs font-semibold text-text-primary"
              >
                Description
              </label>
              <input
                id="cat-desc-input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
                className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cat-team-select"
                className="text-xs font-semibold text-text-primary"
              >
                Support Team *
              </label>
              <div className="relative">
                <select
                  id="cat-team-select"
                  value={supportTeam}
                  onChange={(e) => setSupportTeam(e.target.value)}
                  className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
                >
                  <option value="">Select an active team</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.name}>
                      {team.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <ToggleFieldCard
                id="cat-approval-toggle"
                title="Requires Approval"
                description="New tickets in this category must be approved by an authorized supervisor before work begins."
                checked={requiresApproval}
                onCheckedChange={setRequiresApproval}
              />
              <ToggleFieldCard
                id="cat-active-toggle"
                title="Active"
                description="Available for new ticket requests."
                checked={active}
                onCheckedChange={setActive}
              />
            </div>
          </div>

          {/* Footer */}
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
              {isEdit ? "Save Changes" : "Create Category"}
            </AppButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
