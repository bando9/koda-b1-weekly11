import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/shared/FormField";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { useNavigate } from "react-router";
import { useAuth } from "@/contexts/AuthContext";

export function LoginPage({ onLoginSuccess, initialError = "" }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(initialError);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (apiError) setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = "email is required.";
    if (!form.password) nextErrors.password = "Password is required.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsLoading(true);
    setApiError("");

    try {
      const loggedInUser = await login({
        email: form.email.trim(),
        password: form.password,
      });
      onLoginSuccess?.(loggedInUser);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setApiError(
        err?.message ||
          "Unable to sign in. Check your credentials and try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex w-full max-w-110 flex-col gap-3">
      <Card className="w-full rounded-surface border border-border bg-surface p-6 shadow-none md:p-8">
        {/* Header Form */}
        <div className="mb-6 flex flex-col gap-1.5">
          <p className="hidden text-[11px] font-semibold tracking-wider text-primary uppercase md:block">
            Secure Sign-In
          </p>
          <h2 className="text-page-heading text-text-primary">
            Sign in to KodaDesk
          </h2>
          <p className="text-body text-text-secondary">
            Use your company credentials to access your workspace.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
          noValidate
        >
          <FormField
            id="email"
            label="email"
            type="text"
            placeholder="Enter your email"
            value={form.email}
            onChange={handleChange("email")}
            error={errors.email}
            autoComplete="email"
            required
          />

          {/* Password dengan tombol Show/Hide di kanan */}
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <FormField
                id="password"
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange("password")}
                error={errors.password}
                autoComplete="current-password"
                required
              />
            </div>

            <AppButton
              type="button"
              variant="ghost"
              onClick={() => setShowPassword((prev) => !prev)}
              className="mt-6 shrink-0 px-2 hover:bg-transparent md:mt-5.5"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff
                  className="hidden h-4 w-4 md:inline-block"
                  aria-hidden="true"
                />
              ) : (
                <Eye
                  className="hidden h-4 w-4 md:inline-block"
                  aria-hidden="true"
                />
              )}
              <span>{showPassword ? "Hide" : "Show"}</span>
            </AppButton>
          </div>

          {/* Banner error dari API */}
          {apiError && (
            <StatusBanner variant="error" className="flex w-full">
              {apiError}
            </StatusBanner>
          )}

          <AppButton
            type="submit"
            variant="primary"
            isLoading={isLoading}
            className="h-11 w-full"
          >
            Sign In
          </AppButton>

          <div className="hidden pt-1 md:block">
            <AppButton
              type="button"
              variant="ghost"
              onClick={() => navigate("/register")}
              className="min-h-0 px-0 py-1 hover:bg-transparent hover:underline"
            >
              Register (Development)
            </AppButton>
          </div>
        </form>
      </Card>

      <p className="text-xs text-text-secondary md:hidden">Internal use only</p>
    </div>
  );
}
