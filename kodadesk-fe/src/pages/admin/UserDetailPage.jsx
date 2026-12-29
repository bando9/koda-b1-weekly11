import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check, Info } from "lucide-react";
import { AppButton } from "@/components/shared/AppButton";
import { ConfirmActionModal } from "@/components/shared/ConfirmActionModal";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { apiFetch } from "@/services/api";
import { EmployeeRecordCard } from "./components/EmloyeeRecordCard";
import { AssignedRolesCard } from "./components/AssignedRolesCard";

const ROLE_LABELS = {
  REQUESTER: "Requester",
  AGENT: "Agent",
  SUPERVISOR: "Supervisor",
  ADMIN: "Admin",
};

function normalizeUser(u) {
  const isActive =
    typeof u.isActive === "boolean"
      ? u.isActive
      : typeof u.active === "boolean"
        ? u.active
        : String(u.status || "ACTIVE").toUpperCase() === "ACTIVE";

  const roles = Array.isArray(u.roles)
    ? u.roles.map((r) => (typeof r === "string" ? r : r?.code || r?.name || ""))
    : [];

  return {
    id: u.id,
    fullName: u.fullName || u.name || u.username || "—",
    username: u.username || "—",
    employeeNo: u.employeeNumber || u.employeeNo || "—",
    email: u.email || "—",
    supportTeam:
      u.supportTeam?.name ||
      u.supportTeamName ||
      (typeof u.supportTeam === "string" ? u.supportTeam : "—"),
    roles: roles.filter(Boolean),
    status: isActive ? "ACTIVE" : "INACTIVE",
  };
}

function formatRolesSentence(roles) {
  const names = roles.map((r) => ROLE_LABELS[r] || r);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function UserDetailPage() {
  const { id } = useParams();

  const [user, setUser] = useState(null);
  const [draftRoles, setDraftRoles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successBanner, setSuccessBanner] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // "save-roles" | "deactivate" | "activate" | null

  useEffect(() => {
    let cancelled = false;

    const loadUser = async () => {
      try {
        const res = await apiFetch(`/api/users/${id}`);
        if (cancelled) return;
        const normalized = normalizeUser(res);
        setUser(normalized);
        setDraftRoles(normalized.roles);
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load user detail.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadUser();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading user details...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to User Management</span>
        </Link>
        <StatusBanner variant="error" className="flex w-full">
          {error || "User not found."}
        </StatusBanner>
      </div>
    );
  }

  const isActive = user.status === "ACTIVE";

  const isDirty =
    draftRoles.length !== user.roles.length ||
    draftRoles.some((r) => !user.roles.includes(r));

  const handleToggleRole = (roleValue) => {
    setDraftRoles((prev) =>
      prev.includes(roleValue)
        ? prev.filter((r) => r !== roleValue)
        : [...prev, roleValue],
    );
  };

  const handleCancelRoles = () => {
    setDraftRoles(user.roles);
  };

  const handleConfirmSaveRoles = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await apiFetch(`/api/users/${id}/roles`, {
        method: "PUT",
        body: JSON.stringify({ roles: draftRoles }),
      });
      const normalized = updated?.id
        ? normalizeUser(updated)
        : { ...user, roles: draftRoles };
      setUser(normalized);
      setDraftRoles(normalized.roles);
      setSuccessBanner({
        title: "Roles updated",
        message: `${normalized.fullName} now has ${formatRolesSentence(normalized.roles)} roles.`,
      });
      setActiveModal(null);
    } catch (err) {
      setError(err?.message || "Failed to update user roles.");
      setActiveModal(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await apiFetch(`/api/users/${id}/deactivate`, {
        method: "PATCH",
      });
      const normalized = updated?.id
        ? normalizeUser(updated)
        : { ...user, status: "INACTIVE" };
      setUser(normalized);
      setSuccessBanner(null);
      setActiveModal(null);
    } catch (err) {
      setError(err?.message || "Failed to deactivate user.");
      setActiveModal(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmActivate = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await apiFetch(`/api/users/${id}/activate`, {
        method: "PATCH",
      });
      const normalized = updated?.id
        ? normalizeUser(updated)
        : { ...user, status: "ACTIVE" };
      setUser(normalized);
      setSuccessBanner(null);
      setActiveModal(null);
    } catch (err) {
      setError(err?.message || "Failed to activate user.");
      setActiveModal(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Back Link */}
      <div>
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to User Management</span>
        </Link>
      </div>

      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-page-heading text-text-primary">
            {user.fullName}
          </h1>
          <p className="text-body text-text-secondary">
            Employee account · {user.employeeNo}
          </p>
        </div>

        <AppButton
          variant="secondary"
          disabled={isSubmitting}
          onClick={() => setActiveModal(isActive ? "deactivate" : "activate")}
          className="w-full sm:w-auto"
        >
          {isActive ? "Deactivate" : "Activate"}
        </AppButton>
      </div>

      {/* Success Banner (Roles updated) */}
      {successBanner && (
        <div className="flex items-start gap-3 rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
          <Check
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="flex flex-col text-sm">
            <span className="font-semibold">{successBanner.title}</span>
            <span className="text-xs text-emerald-700">
              {successBanner.message}
            </span>
          </div>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <EmployeeRecordCard user={user} />

        <AssignedRolesCard
          selectedRoles={draftRoles}
          onToggleRole={handleToggleRole}
          isDirty={isDirty}
          onCancel={handleCancelRoles}
          onSave={() => setActiveModal("save-roles")}
        />
      </div>

      {/* Modal: Confirm role changes */}
      <ConfirmActionModal
        open={activeModal === "save-roles"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
        title="Confirm role changes"
        description="Verify the permissions being granted before saving."
        cancelLabel="Cancel"
        confirmLabel={isSubmitting ? "Saving..." : "Confirm and Save"}
        confirmVariant="primary"
        onConfirm={handleConfirmSaveRoles}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
            {user.fullName.charAt(0).toUpperCase()}
          </span>
          <span className="text-sm font-semibold text-text-primary">
            {user.fullName} · {user.employeeNo}
          </span>
        </div>

        <div className="flex items-start gap-3 rounded-control bg-amber-50 px-4 py-3 text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-0.5 text-xs">
            <span className="font-semibold">
              Access changes take effect after saving
            </span>
            <span>Confirm only changes approved for this account.</span>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-control bg-primary-soft/60 px-4 py-3 text-primary">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-0.5 text-xs">
            <span className="font-semibold">Proposed roles</span>
            <span>{draftRoles.map((r) => ROLE_LABELS[r] || r).join(", ")}</span>
          </div>
        </div>
      </ConfirmActionModal>

      {/* Modal: Deactivate user account */}
      <ConfirmActionModal
        open={activeModal === "deactivate"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
        title="Deactivate user account?"
        description={`Deactivate ${user.fullName}’s account without deleting historical records.`}
        cancelLabel="Cancel"
        confirmLabel={isSubmitting ? "Deactivating..." : "Deactivate"}
        confirmVariant="danger"
        onConfirm={handleConfirmDeactivate}
      >
        <div className="flex items-start gap-3 rounded-control bg-amber-50 px-4 py-3 text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-0.5 text-xs">
            <span className="font-semibold">Sign-in will be disabled</span>
            <span>Existing ticket and audit relationships are retained.</span>
          </div>
        </div>
      </ConfirmActionModal>

      {/* Modal: Activate user account */}
      <ConfirmActionModal
        open={activeModal === "activate"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
        title="Activate user account?"
        description={`Restore ${user.fullName}’s ability to sign in under assigned permissions.`}
        cancelLabel="Cancel"
        confirmLabel={isSubmitting ? "Activating..." : "Activate"}
        confirmVariant="primary"
        onConfirm={handleConfirmActivate}
      />
    </div>
  );
}
