import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { ReportDateField, ReportSelectField } from "./ReportSelectField";

const APPROVAL_STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Awaiting Approval", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

export function ApprovalReportFilters({
  filters,
  onChange,
  onReset,
  onApply,
  categoryOptions,
  teamOptions,
  isApplying = false,
}) {
  return (
    <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none">
      <h2 className="text-sm font-semibold text-text-primary">Filters</h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ReportSelectField
          id="ar-status"
          label="Approval status"
          value={filters.status}
          onChange={(v) => onChange("status", v)}
          options={APPROVAL_STATUS_OPTIONS}
        />
        <ReportSelectField
          id="ar-category"
          label="Category"
          value={filters.categoryId}
          onChange={(v) => onChange("categoryId", v)}
          options={categoryOptions}
        />
        <ReportSelectField
          id="ar-team"
          label="Support team"
          value={filters.supportTeamId}
          onChange={(v) => onChange("supportTeamId", v)}
          options={teamOptions}
        />
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ReportDateField
            id="ar-date-from"
            label="Requested Date · From"
            value={filters.from}
            max={filters.to}
            onChange={(v) => onChange("from", v)}
          />
          <ReportDateField
            id="ar-date-to"
            label="Requested Date · To"
            value={filters.to}
            min={filters.from}
            onChange={(v) => onChange("to", v)}
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onReset}
            className="h-10 px-3 text-sm font-semibold text-primary hover:underline"
          >
            Reset
          </button>
          <AppButton
            type="button"
            variant="secondary"
            onClick={onApply}
            isLoading={isApplying}
          >
            Apply Filters
          </AppButton>
        </div>
      </div>
    </Card>
  );
}
