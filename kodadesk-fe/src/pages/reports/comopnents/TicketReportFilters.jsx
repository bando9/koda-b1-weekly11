import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" },
];

const TYPE_OPTIONS = [
  { label: "All types", value: "ALL" },
  { label: "Incident", value: "INCIDENT" },
  { label: "Request", value: "REQUEST" },
];

const PRIORITY_OPTIONS = [
  { label: "All priorities", value: "ALL" },
  { label: "Low", value: "LOW" },
  { label: "Medium", value: "MEDIUM" },
  { label: "High", value: "HIGH" },
];

const CATEGORY_OPTIONS = [
  { label: "All categories", value: "ALL" },
  { label: "Hardware Repair", value: "Hardware Repair" },
  { label: "Access Request", value: "Access Request" },
  { label: "Asset Request", value: "Asset Request" },
];

const TEAM_OPTIONS = [{ label: "IT Support", value: "IT Support" }];

const ASSIGNEE_OPTIONS = [
  { label: "All assignees", value: "ALL" },
  { label: "Bayu", value: "Bayu" },
  { label: "Unassigned", value: "Unassigned" },
];

function SelectField({ id, label, value, onChange, options }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-text-primary">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function TicketReportFilters({ filters, onChange, onReset, onApply }) {
  return (
    <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none">
      <h2 className="text-sm font-semibold text-text-primary">Filters</h2>

      {/* Row 1: 6 Dropdowns */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <SelectField
          id="tr-status"
          label="Ticket status"
          value={filters.status}
          onChange={(v) => onChange("status", v)}
          options={STATUS_OPTIONS}
        />
        <SelectField
          id="tr-type"
          label="Ticket type"
          value={filters.type}
          onChange={(v) => onChange("type", v)}
          options={TYPE_OPTIONS}
        />
        <SelectField
          id="tr-priority"
          label="Priority"
          value={filters.priority}
          onChange={(v) => onChange("priority", v)}
          options={PRIORITY_OPTIONS}
        />
        <SelectField
          id="tr-category"
          label="Category"
          value={filters.category}
          onChange={(v) => onChange("category", v)}
          options={CATEGORY_OPTIONS}
        />
        <SelectField
          id="tr-team"
          label="Support team"
          value={filters.team}
          onChange={(v) => onChange("team", v)}
          options={TEAM_OPTIONS}
        />
        <SelectField
          id="tr-assignee"
          label="Assignee"
          value={filters.assignee}
          onChange={(v) => onChange("assignee", v)}
          options={ASSIGNEE_OPTIONS}
        />
      </div>

      {/* Row 2: Date range + Reset & Apply */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="tr-date-from"
              className="text-xs font-semibold text-text-primary"
            >
              Created Date · From
            </label>
            <input
              id="tr-date-from"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => onChange("dateFrom", e.target.value)}
              className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary sm:w-48"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="tr-date-to"
              className="text-xs font-semibold text-text-primary"
            >
              Created Date · To
            </label>
            <input
              id="tr-date-to"
              type="date"
              value={filters.dateTo}
              onChange={(e) => onChange("dateTo", e.target.value)}
              className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary sm:w-48"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onReset}
            className="h-10 px-3 text-sm font-semibold text-primary hover:underline"
          >
            Reset
          </button>
          <AppButton type="button" variant="secondary" onClick={onApply}>
            Apply Filters
          </AppButton>
        </div>
      </div>
    </Card>
  );
}
