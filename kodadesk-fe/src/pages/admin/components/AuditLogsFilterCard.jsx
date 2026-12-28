import { ChevronDown, Search } from "lucide-react";
import { Card } from "@/components/ui/card";

export function AuditLogsFilterCard({
  searchQuery,
  onSearchChange,
  actionFilter,
  onActionChange,
  entityFilter,
  onEntityChange,
  actorFilter,
  onActorChange,
  dateRangeFilter,
  onDateRangeChange,
  actionOptions,
  entityOptions,
  actorOptions,
  dateRangeOptions,
  onReset,
}) {
  return (
    <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none xl:flex-row xl:items-end">
      {/* Search */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <label
          htmlFor="audit-search-input"
          className="text-xs font-semibold text-text-primary"
        >
          Search
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <input
            id="audit-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search action, actor, or entity"
            className="h-10 w-full rounded-control border border-border bg-surface pr-3.5 pl-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
          />
        </div>
      </div>

      {/* Dropdown Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:flex xl:items-end">
        {/* Action */}
        <div className="flex w-full flex-col gap-1.5 xl:w-40">
          <label
            htmlFor="audit-action-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Action
          </label>
          <div className="relative">
            <select
              id="audit-action-filter"
              value={actionFilter}
              onChange={(e) => onActionChange(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {actionOptions.map((opt) => (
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

        {/* Entity type */}
        <div className="flex w-full flex-col gap-1.5 xl:w-36">
          <label
            htmlFor="audit-entity-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Entity type
          </label>
          <div className="relative">
            <select
              id="audit-entity-filter"
              value={entityFilter}
              onChange={(e) => onEntityChange(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {entityOptions.map((opt) => (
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

        {/* Actor */}
        <div className="flex w-full flex-col gap-1.5 xl:w-32">
          <label
            htmlFor="audit-actor-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Actor
          </label>
          <div className="relative">
            <select
              id="audit-actor-filter"
              value={actorFilter}
              onChange={(e) => onActorChange(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {actorOptions.map((opt) => (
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

        {/* Date range */}
        <div className="flex w-full flex-col gap-1.5 xl:w-36">
          <label
            htmlFor="audit-date-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Date range
          </label>
          <div className="relative">
            <select
              id="audit-date-filter"
              value={dateRangeFilter}
              onChange={(e) => onDateRangeChange(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {dateRangeOptions.map((opt) => (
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
      </div>

      {/* Reset Button */}
      <button
        type="button"
        onClick={onReset}
        className="h-10 shrink-0 px-3 text-sm font-semibold text-primary hover:underline"
      >
        Reset
      </button>
    </Card>
  );
}
