import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { apiFetch } from "@/services/api";
import { cn } from "@/lib/utils";
import { CategoryFormModal } from "./components/CategoryFormModal";

const APPROVAL_OPTIONS = [
  { label: "Any", value: "ALL" },
  { label: "Yes", value: "YES" },
  { label: "No", value: "NO" },
];

const STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

function extractList(res) {
  if (Array.isArray(res)) return res;
  return res?.content || res?.items || res?.data || [];
}

function generateCategoryCode(name) {
  return String(name || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeCategory(c) {
  const active =
    typeof c.isActive === "boolean"
      ? c.isActive
      : typeof c.active === "boolean"
        ? c.active
        : String(c.status || "ACTIVE").toUpperCase() === "ACTIVE";

  return {
    id: c.id,
    code: c.code || "",
    name: c.name || "—",
    description: c.description || "",
    supportTeamId:
      c.supportTeamId ??
      c.defaultSupportTeamId ??
      c.supportTeam?.id ??
      c.defaultSupportTeam?.id ??
      null,
    supportTeam:
      c.supportTeamName ||
      c.defaultSupportTeamName ||
      c.supportTeam?.name ||
      c.defaultSupportTeam?.name ||
      (typeof c.supportTeam === "string" ? c.supportTeam : "—"),
    requiresApproval: Boolean(
      c.requiresApproval ?? c.approvalRequired ?? false,
    ),
    active,
  };
}

export function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [teams, setTeams] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [categoriesRes, teamsRes] = await Promise.all([
        apiFetch("/api/categories"),
        apiFetch("/api/support-teams"),
      ]);

      setCategories(extractList(categoriesRes).map(normalizeCategory));
      setTeams(extractList(teamsRes));
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load categories.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [categoriesRes, teamsRes] = await Promise.all([
          apiFetch("/api/categories"),
          apiFetch("/api/support-teams"),
        ]);

        if (cancelled) return;
        setCategories(extractList(categoriesRes).map(normalizeCategory));
        setTeams(extractList(teamsRes));
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load categories.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const teamOptions = useMemo(() => {
    const names = new Set();
    teams.forEach((t) => {
      if (t?.name) names.add(t.name);
    });
    categories.forEach((c) => {
      if (c.supportTeam && c.supportTeam !== "—") names.add(c.supportTeam);
    });

    return [
      { label: "All teams", value: "ALL" },
      ...Array.from(names).map((name) => ({ label: name, value: name })),
    ];
  }, [teams, categories]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return categories.filter((cat) => {
      if (teamFilter !== "ALL" && cat.supportTeam !== teamFilter) {
        return false;
      }
      if (approvalFilter === "YES" && !cat.requiresApproval) {
        return false;
      }
      if (approvalFilter === "NO" && cat.requiresApproval) {
        return false;
      }
      if (statusFilter === "ACTIVE" && !cat.active) {
        return false;
      }
      if (statusFilter === "INACTIVE" && cat.active) {
        return false;
      }
      if (
        q &&
        !String(cat.name).toLowerCase().includes(q) &&
        !String(cat.description).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [categories, searchQuery, teamFilter, approvalFilter, statusFilter]);

  const handleReset = () => {
    setSearchQuery("");
    setTeamFilter("ALL");
    setApprovalFilter("ALL");
    setStatusFilter("ALL");
  };

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (category) => {
    setEditingCategory(category);
    setModalOpen(true);
  };

  const handleSubmitCategory = async (payload) => {
    setIsSubmitting(true);
    setActionError("");
    setSuccessBanner(null);

    try {
      const matchedTeam = teams.find(
        (t) =>
          Number(t.id) === Number(payload.supportTeamId) ||
          t.name === payload.supportTeam,
      );
      const supportTeamId =
        matchedTeam?.id ?? payload.supportTeamId ?? teams[0]?.id ?? null;

      if (!supportTeamId) {
        setActionError("Please select a valid support team.");
        setIsSubmitting(false);
        return;
      }

      const body = {
        code: payload.code?.trim() || generateCategoryCode(payload.name),
        name: payload.name,
        description: payload.description || "",
        supportTeamId: Number(supportTeamId),
        requiresApproval: Boolean(payload.requiresApproval),
        active: payload.active ?? true,
      };

      if (payload.id) {
        await apiFetch(`/api/categories/${payload.id}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });

        await fetchData();
        setSuccessBanner({
          title: "Category saved",
          mobileMessage: "Changes apply to new tickets only.",
          message: payload.requiresApproval
            ? `${payload.name} requires approval for new tickets. Existing approvals are unchanged.`
            : `${payload.name} does not require approval for new tickets. Existing approvals are unchanged.`,
        });
      } else {
        await apiFetch("/api/categories", {
          method: "POST",
          body: JSON.stringify(body),
        });

        await fetchData();
        setSuccessBanner({
          title: "Category created",
          mobileMessage: "Changes apply to new tickets only.",
          message: `${payload.name} has been added to ${
            matchedTeam?.name || payload.supportTeam || "the support team"
          }.`,
        });
      }

      setModalOpen(false);
      setEditingCategory(null);
    } catch (err) {
      setActionError(err?.message || "Failed to save category.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading categories...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {(error || actionError) && (
        <StatusBanner variant="error" className="flex w-full">
          {error || actionError}
        </StatusBanner>
      )}

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">Categories</h1>
          <p className="text-body text-text-secondary">
            <span className="md:hidden">
              Manage ticket routing and approval.
            </span>
            <span className="hidden md:inline">
              Configure ticket routing and supervisor approval requirements.
            </span>
          </p>
        </div>

        <AppButton
          variant="primary"
          disabled={isSubmitting}
          onClick={handleOpenCreate}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Category</span>
        </AppButton>
      </div>

      {/* Success Banner (Category saved / created) */}
      {successBanner && (
        <div className="flex items-start gap-3 rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
          <Check
            className="mt-0.5 hidden h-4 w-4 shrink-0 text-emerald-700 md:block"
            aria-hidden="true"
          />
          <div className="flex flex-col text-sm">
            <span className="font-semibold">{successBanner.title}</span>
            <span className="text-xs text-emerald-700 md:hidden">
              {successBanner.mobileMessage}
            </span>
            <span className="hidden text-xs text-emerald-700 md:inline">
              {successBanner.message}
            </span>
          </div>
        </div>
      )}

      {/* Filter Card (Desktop) */}
      <Card className="hidden flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none md:flex lg:flex-row lg:items-end">
        {/* Search */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label
            htmlFor="category-search-input"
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
              id="category-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories"
              className="h-10 w-full rounded-control border border-border bg-surface pr-3.5 pl-10 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
            />
          </div>
        </div>

        {/* Support team */}
        <div className="flex w-full flex-col gap-1.5 sm:w-40">
          <label
            htmlFor="category-team-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Support team
          </label>
          <div className="relative">
            <select
              id="category-team-filter"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {teamOptions.map((opt) => (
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

        {/* Approval required */}
        <div className="flex w-full flex-col gap-1.5 sm:w-40">
          <label
            htmlFor="category-approval-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Approval required
          </label>
          <div className="relative">
            <select
              id="category-approval-filter"
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {APPROVAL_OPTIONS.map((opt) => (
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

        {/* Status */}
        <div className="flex w-full flex-col gap-1.5 sm:w-36">
          <label
            htmlFor="category-status-filter"
            className="text-xs font-semibold text-text-primary"
          >
            Status
          </label>
          <div className="relative">
            <select
              id="category-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3.5 text-sm text-text-primary outline-none transition-colors focus:border-primary"
            >
              {STATUS_OPTIONS.map((opt) => (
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

        {/* Reset */}
        <button
          type="button"
          onClick={handleReset}
          className="h-10 shrink-0 px-3 text-sm font-semibold text-primary hover:underline"
        >
          Reset
        </button>
      </Card>

      {/* Mobile Card List */}
      <div className="flex flex-col gap-3 md:hidden">
        {filteredCategories.map((cat) => (
          <Card
            key={cat.id}
            className="flex flex-col gap-1.5 rounded-surface border border-border bg-surface p-4 shadow-none"
          >
            <h2 className="text-sm font-semibold text-text-primary">
              {cat.name}
            </h2>
            <p className="text-xs text-text-secondary">
              {cat.supportTeam} · {cat.active ? "Active" : "Inactive"}
            </p>
            <p className="text-xs text-text-secondary">
              Requires approval: {cat.requiresApproval ? "Yes" : "No"}
            </p>

            <div className="pt-2">
              <AppButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleOpenEdit(cat)}
                className="w-fit"
              >
                Edit {cat.name}
              </AppButton>
            </div>
          </Card>
        ))}

        {filteredCategories.length === 0 && (
          <Card className="rounded-surface border border-border bg-surface p-6 text-center text-sm text-text-secondary shadow-none">
            No matching categories found.
          </Card>
        )}
      </div>

      {/* Table Card (Desktop) */}
      <Card className="hidden overflow-hidden rounded-surface border border-border bg-surface shadow-none md:block">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border bg-background/60 hover:bg-background/60">
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Category Name
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Support Team
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Approval Required
                </TableHead>
                <TableHead className="text-xs font-semibold text-text-secondary uppercase">
                  Status
                </TableHead>
                <TableHead className="px-6 text-xs font-semibold text-text-secondary uppercase">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredCategories.map((cat) => (
                <TableRow
                  key={cat.id}
                  className="border-b border-border transition-colors hover:bg-background/40"
                >
                  <TableCell className="px-6 py-4 font-semibold text-text-primary">
                    {cat.name}
                  </TableCell>
                  <TableCell className="py-4 text-text-secondary">
                    {cat.supportTeam}
                  </TableCell>
                  <TableCell className="py-4 text-text-secondary">
                    {cat.requiresApproval ? "Yes" : "No"}
                  </TableCell>
                  <TableCell className="py-4">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                        cat.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600",
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          cat.active ? "bg-emerald-600" : "bg-slate-500",
                        )}
                      />
                      {cat.active ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(cat)}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      Edit
                    </button>
                  </TableCell>
                </TableRow>
              ))}

              {filteredCategories.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    No matching categories found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer / Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-6 py-4 text-xs text-text-secondary sm:flex-row">
          <span>
            {filteredCategories.length === 0
              ? "Showing 0 categories"
              : `Showing 1–${filteredCategories.length} of ${filteredCategories.length} categories`}
          </span>
          <div className="flex items-center gap-3">
            <span>Rows: 10</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled
                aria-label="Previous page"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-text-secondary disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary font-semibold text-white">
                1
              </span>
              <button
                type="button"
                disabled
                aria-label="Next page"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-text-secondary disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Modal Create / Edit Category */}
      <CategoryFormModal
        key={editingCategory?.id || "create-category"}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingCategory(null);
        }}
        initialData={editingCategory}
        teams={teams}
        isLoading={isSubmitting}
        onSubmit={handleSubmitCategory}
      />
    </div>
  );
}
