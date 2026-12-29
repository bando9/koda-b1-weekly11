import { useMemo, useState } from "react";
import { Info, Search, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";
import { cn } from "@/lib/utils";

export function AddTeamMemberModal({
  open,
  onOpenChange,
  teamName = "IT Support",
  eligibleUsers = [],
  isLoading = false,
  onConfirm,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return eligibleUsers;
    return eligibleUsers.filter(
      (u) =>
        String(u.name || "")
          .toLowerCase()
          .includes(q) ||
        String(u.email || "")
          .toLowerCase()
          .includes(q),
    );
  }, [eligibleUsers, searchQuery]);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setSearchQuery("");
      setSelectedUserId(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedUserId || isLoading) return;
    onConfirm?.(selectedUserId);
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
              Add Team Member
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
            Choose an active user with an eligible role.
          </DialogDescription>

          {/* Search Input */}
          <div className="mt-5 flex flex-col gap-2">
            <label
              htmlFor="search-eligible-users"
              className="text-xs font-semibold text-text-primary"
            >
              User *
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
              <input
                id="search-eligible-users"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search eligible users"
                className="h-10 w-full rounded-control border border-border bg-surface pr-3.5 pl-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
              />
            </div>
          </div>

          {/* Empty State Callout / List User */}
          <div className="mt-4 flex max-h-64 flex-col gap-2 overflow-y-auto">
            {filteredUsers.length === 0 ? (
              <div className="flex items-start gap-3 rounded-control bg-primary-soft/60 px-4 py-3.5">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold text-primary">
                    {eligibleUsers.length === 0
                      ? "No eligible users in this snapshot"
                      : "No matching users found"}
                  </span>
                  <span className="text-xs leading-relaxed text-primary/90">
                    {eligibleUsers.length === 0
                      ? `The available agents and supervisors are already members of ${teamName}.`
                      : "Try a different name or email keyword."}
                  </span>
                </div>
              </div>
            ) : (
              filteredUsers.map((user) => {
                const isSelected = selectedUserId === user.id;
                const initial = (user.name || "U").charAt(0).toUpperCase();

                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setSelectedUserId(user.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-control border px-3.5 py-2.5 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-primary-soft/50"
                        : "border-border bg-surface hover:bg-background/60",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                        {initial}
                      </span>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-text-primary">
                          {user.name}
                        </span>
                        <span className="text-xs text-text-secondary">
                          {user.roleLabel || "Agent"}
                          {user.email ? ` · ${user.email}` : ""}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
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
              disabled={!selectedUserId || isLoading}
              isLoading={isLoading}
            >
              Add Member
            </AppButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
