import { useState } from "react";
import { Check, Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { cn } from "@/lib/utils";

const ROLE_LABELS = {
  REQUESTER: "Requester",
  AGENT: "Agent",
  SUPERVISOR: "Supervisor",
  ADMIN: "Admin",
};

export function MyProfilePage() {
  const { user } = useAuth();

  const fullName = user?.fullName || user?.name || "Maya";
  const username = user?.username || "maya";
  const employeeNo = user?.employeeNo || "EMP-104";
  const email = user?.email || "maya@kodadesk.example";
  const supportTeam = user?.supportTeam || "—";
  const roles = (user?.roles || ["ADMIN"]).map((r) => String(r).toUpperCase());
  const isActive = (user?.status || "ACTIVE").toUpperCase() === "ACTIVE";
  const initial = fullName.charAt(0).toUpperCase();

  // State form ubah password (opsional / siap dihubungkan ke API)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [passwordError, setPasswordError] = useState("");

  const isPasswordFormFilled =
    currentPassword.trim() && newPassword.trim() && confirmPassword.trim();

  const handleChangePassword = (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordMessage(null);

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Password confirmation does not match.");
      return;
    }

    // TODO: hubungkan ke endpoint backend PUT /api/profile/password
    setPasswordMessage("Password updated successfully.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const summaryDetails = [
    ["Full name", fullName],
    ["Username", username],
    ["Employee number", employeeNo],
    ["Email", email],
    ["Support team", supportTeam],
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
          Account
        </span>
        <h1 className="text-page-heading text-text-primary">My Profile</h1>
        <p className="text-body text-text-secondary">
          View your employee account details, assigned roles, and security
          settings.
        </p>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left Column: Employee Summary Card */}
        <Card className="flex flex-col gap-5 rounded-surface border border-border bg-surface p-6 shadow-none">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-base font-semibold text-primary">
                {initial}
              </div>
              <div className="flex flex-col">
                <h2 className="text-section-heading text-text-primary">
                  {fullName}
                </h2>
                <span className="text-xs text-text-secondary">
                  Employee record
                </span>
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
            {summaryDetails.map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3"
              >
                <span className="text-text-secondary">{label}</span>
                <span className="text-right font-medium text-text-primary">
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* Assigned Roles Badges */}
          <div className="flex flex-col gap-2.5 border-t border-border pt-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-secondary uppercase">
              <ShieldCheck
                className="h-3.5 w-3.5 text-primary"
                aria-hidden="true"
              />
              <span>Assigned Roles</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {roles.map((role) => (
                <span
                  key={role}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {ROLE_LABELS[role] || role}
                </span>
              ))}
            </div>
          </div>
        </Card>

        {/* Right Column: Account Info & Security */}
        <div className="flex flex-col gap-6">
          {/* Read-only Account Details */}
          <Card className="flex flex-col gap-5 rounded-surface border border-border bg-surface p-6 shadow-none">
            <div className="flex flex-col gap-1">
              <h2 className="text-section-heading text-text-primary">
                Account information
              </h2>
              <p className="text-body text-text-secondary">
                Employee identity fields are managed by your administrator.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-primary">
                  Full name
                </label>
                <input
                  type="text"
                  value={fullName}
                  readOnly
                  className="h-10 w-full rounded-control border border-border bg-background/60 px-3.5 text-sm text-text-primary outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-primary">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  readOnly
                  className="h-10 w-full rounded-control border border-border bg-background/60 px-3.5 text-sm text-text-primary outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-primary">
                  Employee number
                </label>
                <input
                  type="text"
                  value={employeeNo}
                  readOnly
                  className="h-10 w-full rounded-control border border-border bg-background/60 px-3.5 text-sm text-text-primary outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-primary">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  readOnly
                  className="h-10 w-full rounded-control border border-border bg-background/60 px-3.5 text-sm text-text-primary outline-none"
                />
              </div>
            </div>
          </Card>

          {/* Change Password Card */}
          <Card className="flex flex-col gap-5 rounded-surface border border-border bg-surface p-6 shadow-none">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="text-section-heading text-text-primary">
                  Security
                </h2>
              </div>
              <p className="text-body text-text-secondary">
                Update your password regularly to keep your account secure.
              </p>
            </div>

            {passwordMessage && (
              <div className="flex items-start gap-2.5 rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                <Check
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <span className="font-medium">{passwordMessage}</span>
              </div>
            )}

            {passwordError && (
              <div className="rounded-control border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {passwordError}
              </div>
            )}

            <form
              onSubmit={handleChangePassword}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="current-password"
                  className="text-xs font-semibold text-text-primary"
                >
                  Current password
                </label>
                <input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="new-password"
                    className="text-xs font-semibold text-text-primary"
                  >
                    New password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="confirm-password"
                    className="text-xs font-semibold text-text-primary"
                  >
                    Confirm new password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="h-10 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end pt-1">
                <AppButton
                  type="submit"
                  variant="primary"
                  disabled={!isPasswordFormFilled}
                >
                  Update Password
                </AppButton>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
