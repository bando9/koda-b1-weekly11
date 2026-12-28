import { ShieldCheck } from "lucide-react";

export function ReportScopeBanner({
  scopeText = "IT Support · Authorized teams only",
  timezone = "WIB (UTC+7)",
}) {
  return (
    <div className="hidden flex-col gap-2 rounded-control border border-border bg-primary-soft/40 px-4 py-3 text-xs md:flex md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-2 text-text-primary">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span className="font-semibold text-primary">Report scope</span>
        <span className="text-text-secondary">{scopeText}</span>
      </div>

      <span className="shrink-0 font-medium text-text-secondary">
        {timezone}
      </span>
    </div>
  );
}
