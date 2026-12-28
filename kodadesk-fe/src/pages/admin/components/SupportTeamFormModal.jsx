import { useState } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";
import { ToggleFieldCard } from "@/components/shared/ToggleFieldCard";

export function SupportTeamFormModal({
  open,
  onOpenChange,
  initialData = null,
  isLoading = false,
  onSubmit,
}) {
  const isEdit = Boolean(initialData);

  const [name, setName] = useState(initialData?.name || "");
  const [description, setDescription] = useState(
    initialData?.description || "",
  );
  const [active, setActive] = useState(initialData?.active ?? true);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setName(initialData?.name || "");
      setDescription(initialData?.description || "");
      setActive(initialData?.active ?? true);
    }
    onOpenChange(nextOpen);
  };

  const isSubmitDisabled = !name.trim();

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (isSubmitDisabled) return;

    onSubmit?.({
      ...(initialData?.id ? { id: initialData.id } : {}),
      name: name.trim(),
      description: description.trim(),
      active,
    });
    handleOpenChange(false);
  };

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
              {isEdit ? "Edit Support Team" : "Create Support Team"}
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
            Configure the team that receives routed tickets.
          </DialogDescription>

          {/* Form Fields */}
          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="team-name-input"
                className="text-xs font-semibold text-text-primary"
              >
                Team Name *
              </label>
              <input
                id="team-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter team name"
                className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="team-desc-input"
                className="text-xs font-semibold text-text-primary"
              >
                Description
              </label>
              <input
                id="team-desc-input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
                className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
              />
            </div>

            <ToggleFieldCard
              id="team-active-toggle"
              title="Active"
              description="Inactive teams cannot receive new routing or assignments."
              checked={active}
              onCheckedChange={setActive}
            />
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
              {isEdit ? "Save Changes" : "Create Team"}
            </AppButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
