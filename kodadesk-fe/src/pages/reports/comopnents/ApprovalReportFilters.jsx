import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";

const APPROVAL_STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Awaiting Approval", value: "AWAITING_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

const CATEGORY_OPTIONS = [
  { label: "All categories", value: "ALL" },
  { label: "Access Request", value: "Access Request" },
  { label: "Asset Request", value: "Asset Request" },
];

const TEAM_OPTIONS = [{ label: "IT Support", value: "IT Support" }];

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

export function ApprovalReportFilters({ filters, onChange, onReset, onApply }) {
  return (
    <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none">
      <h2 className="text-sm font-semibold text-text-primary">Filters</h2>

      {/* Row 1: 3 Dropdowns */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SelectField
          id="ar-status"
          label="Approval status"
          value={filters.status}
          onChange={(v) => onChange("status", v)}
          options={APPROVAL_STATUS_OPTIONS}
        />
        <SelectField
          id="ar-category"
          label="Category"
          value={filters.category}
          onChange={(v) => onChange("category", v)}
          options={CATEGORY_OPTIONS}
        />
        <SelectField
          id="ar-team"
          label="Support team"
          value={filters.team}
          onChange={(v) => onChange("team", v)}
          options={TEAM_OPTIONS}
        />
      </div>

      {/* Row 2: Date range + Reset & Apply */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="ar-date-from"
              className="text-xs font-semibold text-text-primary"
            >
              Requested Date · From
            </label>
            <input
              id="ar-date-from"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => onChange("dateFrom", e.target.value)}
              className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary sm:w-48"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="ar-date-to"
              className="text-xs font-semibold text-text-primary"
            >
              Requested Date · To
            </label>
            <input
              id="ar-date-to"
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
