import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { ReportDateField, ReportSelectField } from "./ReportSelectField";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "On Hold", value: "PENDING" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const PRIORITY_OPTIONS = [
  { label: "All priorities", value: "ALL" },
  { label: "Low", value: "LOW" },
  { label: "Medium", value: "MEDIUM" },
  { label: "High", value: "HIGH" },
];

export function TicketReportFilters({
  filters,
  onChange,
  onReset,
  onApply,
  categoryOptions,
  teamOptions,
  assigneeOptions,
  isApplying = false,
}) {
  return (
    <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none">
      <h2 className="text-sm font-semibold text-text-primary">Filters</h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <ReportSelectField
          id="tr-status"
          label="Ticket status"
          value={filters.status}
          onChange={(v) => onChange("status", v)}
          options={STATUS_OPTIONS}
        />
        <ReportSelectField
          id="tr-priority"
          label="Priority"
          value={filters.priority}
          onChange={(v) => onChange("priority", v)}
          options={PRIORITY_OPTIONS}
        />
        <ReportSelectField
          id="tr-category"
          label="Category"
          value={filters.categoryId}
          onChange={(v) => onChange("categoryId", v)}
          options={categoryOptions}
        />
        <ReportSelectField
          id="tr-team"
          label="Support team"
          value={filters.supportTeamId}
          onChange={(v) => onChange("supportTeamId", v)}
          options={teamOptions}
        />
        <ReportSelectField
          id="tr-assignee"
          label="Assignee"
          value={filters.assigneeId}
          onChange={(v) => onChange("assigneeId", v)}
          options={assigneeOptions}
          disabled={filters.supportTeamId === "ALL"}
        />
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ReportDateField
            id="tr-date-from"
            label="Created Date · From"
            value={filters.from}
            max={filters.to}
            onChange={(v) => onChange("from", v)}
          />
          <ReportDateField
            id="tr-date-to"
            label="Created Date · To"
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
