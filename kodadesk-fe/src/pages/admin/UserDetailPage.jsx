import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check, Info } from "lucide-react";
import { AppButton } from "@/components/shared/AppButton";
import { ConfirmActionModal } from "@/components/shared/ConfirmActionModal";
import { EmployeeRecordCard } from "./components/EmloyeeRecordCard";
import { AssignedRolesCard } from "./components/AssignedRolesCard";

const ROLE_LABELS = {
  REQUESTER: "Requester",
  AGENT: "Agent",
  SUPERVISOR: "Supervisor",
  ADMIN: "Admin",
};

// Mock data sementara sesuai screenshot
const MOCK_USERS_MAP = {
  rani: {
    id: "rani",
    fullName: "Rani",
    username: "rani",
    employeeNo: "EMP-101",
    email: "rani@kodadesk.example",
    supportTeam: "—",
    roles: ["REQUESTER"],
    status: "ACTIVE",
  },
  dimas: {
    id: "dimas",
    fullName: "Dimas",
    username: "dimas",
    employeeNo: "EMP-102",
    email: "dimas@kodadesk.example",
    supportTeam: "IT Support",
    roles: ["SUPERVISOR"],
    status: "ACTIVE",
  },
  bayu: {
    id: "bayu",
    fullName: "Bayu",
    username: "bayu",
    employeeNo: "EMP-103",
    email: "bayu@kodadesk.example",
    supportTeam: "IT Support",
    roles: ["AGENT"],
    status: "ACTIVE",
  },
  maya: {
    id: "maya",
    fullName: "Maya",
    username: "maya",
    employeeNo: "EMP-104",
    email: "maya@kodadesk.example",
    supportTeam: "—",
    roles: ["ADMIN"],
    status: "ACTIVE",
  },
};

function formatRolesSentence(roles) {
  const names = roles.map((r) => ROLE_LABELS[r] || r);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function UserDetailPage() {
  const { id } = useParams();
  const initialUser = MOCK_USERS_MAP[id] || MOCK_USERS_MAP["bayu"];

  const [user, setUser] = useState(initialUser);
  const [draftRoles, setDraftRoles] = useState(initialUser.roles);
  const [successBanner, setSuccessBanner] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // "save-roles" | "deactivate" | "activate" | null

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

  const handleConfirmSaveRoles = () => {
    setUser((prev) => ({ ...prev, roles: draftRoles }));
    setSuccessBanner({
      title: "Roles updated",
      message: `${user.fullName} now has ${formatRolesSentence(draftRoles)} roles.`,
    });
    setActiveModal(null);
  };

  const handleConfirmDeactivate = () => {
    setUser((prev) => ({ ...prev, status: "INACTIVE" }));
    setSuccessBanner(null);
    setActiveModal(null);
  };

  const handleConfirmActivate = () => {
    setUser((prev) => ({ ...prev, status: "ACTIVE" }));
    setSuccessBanner(null);
    setActiveModal(null);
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
        confirmLabel="Confirm and Save"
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
        confirmLabel="Deactivate"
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
        confirmLabel="Activate"
        confirmVariant="primary"
        onConfirm={handleConfirmActivate}
      />
    </div>
  );
}
