import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function EmployeeRecordCard({ user }) {
  const initial = (user.fullName || "?").charAt(0).toUpperCase();
  const isActive = user.status === "ACTIVE";

  const details = [
    ["Full name", user.fullName],
    ["Username", user.username],
    ["Employee number", user.employeeNo],
    ["Email", user.email],
    ["Support team", user.supportTeam || "—"],
  ];

  return (
    <Card className="flex flex-col gap-5 rounded-surface border border-border bg-surface p-6 shadow-none">
      {/* Header Avatar + Nama + Badge Status */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-base font-semibold text-primary">
            {initial}
          </div>
          <div className="flex flex-col">
            <h2 className="text-section-heading text-text-primary">
              {user.fullName}
            </h2>
            <span className="text-xs text-text-secondary">Employee record</span>
          </div>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
            isActive
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-600",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isActive ? "bg-emerald-600" : "bg-slate-500",
            )}
          />
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      {/* Info List */}
      <div className="flex flex-col gap-3 border-t border-border pt-4 text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <span className="text-text-secondary">{label}</span>
            <span className="text-right font-medium text-text-primary">
              {value}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
