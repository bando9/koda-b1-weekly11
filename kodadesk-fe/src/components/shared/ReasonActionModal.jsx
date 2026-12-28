import { useState } from "react";
import { ArrowLeft, X } from "lucide-react";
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
  subtitle = "",
  backLabel = "Back",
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
      setError("This field is required.");
      return;
    }

    onConfirm?.(trimmed);
    resetForm();
  };

  const hasValidationError = Boolean(error);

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
        <form onSubmit={handleSubmit} className="flex flex-col">
          {/* --- MOBILE VIEW --- */}
          <div className="flex flex-col gap-5 md:hidden">
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{backLabel}</span>
            </button>

            <div className="flex flex-col gap-1">
              <h2 className="text-page-heading text-text-primary">{title}</h2>
              {subtitle && (
                <p className="text-body text-text-secondary">{subtitle}</p>
              )}
            </div>

            <div className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5">
              {/* Field Label + Textarea */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="mobile-reason-action-input"
                  className="text-xs font-semibold text-text-primary"
                >
                  {label}{" "}
                  {required && <span className="text-text-primary">*</span>}
                </label>

                <textarea
                  id="mobile-reason-action-input"
                  rows={2}
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder={placeholder}
                  className={cn(
                    "w-full resize-none rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary",
                    hasValidationError
                      ? "border-red-600 focus:border-red-600"
                      : "border-border",
                  )}
                />

                {hasValidationError && (
                  <span className="text-xs font-medium text-red-600">
                    {error}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <AppButton
                  type="submit"
                  variant={confirmVariant === "danger" ? "danger" : "primary"}
                  isLoading={isLoading}
                  className={cn(
                    "h-11 w-full",
                    confirmVariant === "danger" &&
                      "bg-red-700 text-white hover:bg-red-800",
                    hasValidationError && "opacity-60",
                  )}
                >
                  {confirmLabel}
                </AppButton>

                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={isLoading}
                  onClick={() => handleOpenChange(false)}
                  className="h-11 w-full"
                >
                  {cancelLabel}
                </AppButton>
              </div>
            </div>
          </div>

          {/* --- DESKTOP VIEW --- */}
          <div className="hidden flex-col md:flex">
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
                {label}{" "}
                {required && <span className="text-text-primary">*</span>}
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
                  hasValidationError
                    ? "border-red-600 focus:border-red-600"
                    : "border-border",
                )}
              />

              {hasValidationError && (
                <span className="text-xs font-medium text-red-600">
                  {error}
                </span>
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
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
