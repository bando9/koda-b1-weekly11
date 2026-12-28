import { useState } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppButton } from "@/components/shared/AppButton";
import { cn } from "@/lib/utils";

export function ReasonActionModal({
  open,
  onOpenChange,
  title,
  description,
  children = null,
  label,
  placeholder = "",
  required = true,
  cancelLabel = "Back",
  confirmLabel = "Confirm",
  confirmVariant = "primary", // "primary" | "danger"
  isLoading = false,
  onConfirm,
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const resetForm = () => {
    setValue("");
    setError("");
  };

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();

    if (required && !trimmed) {
      setError(`${label} is required.`);
      return;
    }

    onConfirm?.(trimmed);
    resetForm();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-115 gap-0 rounded-surface border border-border bg-surface p-6 shadow-lg"
      >
        <form onSubmit={handleSubmit} className="flex flex-col">
          {/* Header: Judul + Tombol Close (X) biru */}
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="text-section-heading font-semibold text-text-primary">
              {title}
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

          {/* Deskripsi */}
          <DialogDescription className="mt-2.5 text-body leading-relaxed text-text-secondary">
            {description}
          </DialogDescription>

          {/* Slot Opsional (TicketPreviewBox, dll.) */}
          {children && <div className="mt-4">{children}</div>}

          {/* Field Label + Textarea */}
          <div className="mt-5 flex flex-col gap-2">
            <label
              htmlFor="reason-action-input"
              className="text-xs font-semibold text-text-primary"
            >
              {label} {required && <span className="text-text-primary">*</span>}
            </label>

            <textarea
              id="reason-action-input"
              rows={3}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError("");
              }}
              placeholder={placeholder}
              className={cn(
                "w-full resize-none rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary",
                error ? "border-red-600 focus:border-red-600" : "border-border",
              )}
            />

            {error && (
              <span className="text-xs font-medium text-red-600">{error}</span>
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
              {cancelLabel}
            </AppButton>

            <AppButton
              type="submit"
              variant={confirmVariant === "danger" ? "danger" : "primary"}
              isLoading={isLoading}
              className={cn(
                confirmVariant === "danger" &&
                  "bg-red-700 text-white hover:bg-red-800",
              )}
            >
              {confirmLabel}
            </AppButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
