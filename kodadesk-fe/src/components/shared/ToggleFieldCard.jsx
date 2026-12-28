import { cn } from "@/lib/utils";

export function ToggleFieldCard({
  id,
  title,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-control px-4 py-3.5 transition-colors",
        checked ? "bg-primary-soft/60" : "bg-background/80",
      )}
    >
      <div className="flex flex-col gap-0.5">
        <label
          htmlFor={id}
          className="cursor-pointer text-sm font-semibold text-text-primary"
        >
          {title}
        </label>
        {description && (
          <p className="text-xs leading-relaxed text-text-secondary">
            {description}
          </p>
        )}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange?.(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-primary" : "bg-slate-400/70",
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}
