import { useState } from "react";
import { ArrowLeft, ChevronDown, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";
import { ToggleFieldCard } from "@/components/shared/ToggleFieldCard";
import { cn } from "@/lib/utils";

function toCategoryCode(text) {
  return String(text || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function CategoryFormModal({
  open,
  onOpenChange,
  initialData = null,
  teams = [],
  isLoading = false,
  onSubmit,
}) {
  const isEdit = Boolean(initialData);

  const [code, setCode] = useState(initialData?.code || "");
  const [name, setName] = useState(initialData?.name || "");
  const [description, setDescription] = useState(
    initialData?.description || "",
  );
  const [supportTeamId, setSupportTeamId] = useState(
    initialData?.supportTeamId ? String(initialData.supportTeamId) : "",
  );
  const [requiresApproval, setRequiresApproval] = useState(
    initialData?.requiresApproval ?? false,
  );
  const [active, setActive] = useState(initialData?.active ?? true);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setCode(initialData?.code || "");
      setName(initialData?.name || "");
      setDescription(initialData?.description || "");
      setSupportTeamId(
        initialData?.supportTeamId ? String(initialData.supportTeamId) : "",
      );
      setRequiresApproval(initialData?.requiresApproval ?? false);
      setActive(initialData?.active ?? true);
    }
    onOpenChange(nextOpen);
  };

  const resolvedCode = code.trim() || toCategoryCode(name);

  const isDirty = isEdit
    ? resolvedCode !== (initialData?.code || "") ||
      name.trim() !== (initialData?.name || "") ||
      description.trim() !== (initialData?.description || "") ||
      supportTeamId !==
        (initialData?.supportTeamId ? String(initialData.supportTeamId) : "") ||
      requiresApproval !== Boolean(initialData?.requiresApproval) ||
      active !== (initialData?.active ?? true)
    : true;

  const isSubmitDisabled =
    !name.trim() || !resolvedCode || !supportTeamId || (isEdit && !isDirty);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (isSubmitDisabled || isLoading) return;

    const selectedTeam = teams.find(
      (t) => String(t.id) === String(supportTeamId),
    );

    onSubmit?.({
      ...(initialData?.id ? { id: initialData.id } : {}),
      code: resolvedCode,
      name: name.trim(),
      description: description.trim(),
      supportTeamId: Number(supportTeamId),
      supportTeam: selectedTeam?.name || "",
      requiresApproval,
      active,
    });
  };

  const desktopTitle = isEdit
    ? `Edit Category · ${requiresApproval ? "Approval On" : "Approval Off"}`
    : "Create Category";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          // Mobile: fullscreen view sesuai Figma
          "inset-0 top-0 left-0 h-dvh max-w-none translate-x-0 translate-y-0 gap-0 overflow-y-auto rounded-none border-0 bg-background p-4 shadow-none",
          // Desktop: centered modal dialog
          "md:inset-auto md:top-1/2 md:left-1/2 md:h-auto md:w-full md:max-w-115 md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-surface md:border md:border-border md:bg-surface md:p-6 md:shadow-lg",
        )}
      >
        <form onSubmit={handleFormSubmit} className="flex flex-col">
          {/* --- MOBILE VIEW --- */}
          <div className="flex flex-col gap-5 md:hidden">
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Categories</span>
            </button>

            <div className="flex flex-col gap-1">
              <h2 className="text-page-heading text-text-primary">
                {isEdit ? "Edit Category" : "Create Category"}
              </h2>
              <p className="text-body text-text-secondary">
                Configure routing for new tickets.
              </p>
            </div>

            <div className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5">
              {/* Category Name */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mobile-cat-name-input"
                  className="text-xs font-semibold text-text-primary"
                >
                  Category Name *
                </label>
                <input
                  id="mobile-cat-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (!isEdit) setCode(toCategoryCode(nextName));
                  }}
                  placeholder="Enter a category name"
                  className="h-11 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
                />
              </div>

              {/* Category Code */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mobile-cat-code-input"
                  className="text-xs font-semibold text-text-primary"
                >
                  Category Code *
                </label>
                <input
                  id="mobile-cat-code-input"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(toCategoryCode(e.target.value))}
                  placeholder="e.g. SOFTWARE_ISSUE"
                  className="h-11 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
                />
              </div>

              {/* Support Team */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mobile-cat-team-select"
                  className="text-xs font-semibold text-text-primary"
                >
                  Support Team *
                </label>
                <div className="relative">
                  <select
                    id="mobile-cat-team-select"
                    value={supportTeamId}
                    onChange={(e) => setSupportTeamId(e.target.value)}
                    className="h-11 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
                  >
                    <option value="">Select an active team</option>
                    {teams.map((team) => (
                      <option key={team.id} value={String(team.id)}>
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

              {/* Requires Approval */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mobile-cat-approval-select"
                  className="text-xs font-semibold text-text-primary"
                >
                  Requires Approval
                </label>
                <div className="relative">
                  <select
                    id="mobile-cat-approval-select"
                    value={requiresApproval ? "ON" : "OFF"}
                    onChange={(e) =>
                      setRequiresApproval(e.target.value === "ON")
                    }
                    className="h-11 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
                  >
                    <option value="ON">On</option>
                    <option value="OFF">Off</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                    aria-hidden="true"
                  />
                </div>
                <p className="pt-1 text-xs leading-relaxed text-text-secondary">
                  New tickets in this category must be approved by an authorized
                  supervisor before work begins.
                </p>
              </div>

              <AppButton
                type="submit"
                variant="primary"
                className="mt-1 h-11 w-full"
                disabled={isSubmitDisabled}
                isLoading={isLoading}
              >
                {isEdit ? "Save Changes" : "Create Category"}
              </AppButton>
            </div>
          </div>

          {/* --- DESKTOP VIEW --- */}
          <div className="hidden flex-col md:flex">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <DialogTitle className="text-section-heading font-semibold text-text-primary">
                {desktopTitle}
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
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (!isEdit) setCode(toCategoryCode(nextName));
                  }}
                  placeholder="Enter a category name"
                  className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="cat-code-input"
                  className="text-xs font-semibold text-text-primary"
                >
                  Category Code *
                </label>
                <input
                  id="cat-code-input"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(toCategoryCode(e.target.value))}
                  placeholder="e.g. SOFTWARE_ISSUE"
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
                    value={supportTeamId}
                    onChange={(e) => setSupportTeamId(e.target.value)}
                    className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
                  >
                    <option value="">Select an active team</option>
                    {teams.map((team) => (
                      <option key={team.id} value={String(team.id)}>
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
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
