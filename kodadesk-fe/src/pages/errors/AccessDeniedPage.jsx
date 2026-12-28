import { useNavigate } from "react-router";
import { ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";

export function AccessDeniedPage({
  title = "Access Denied",
  message = "You don’t have permission to view this resource.",
  actionLabel = "Back to Dashboard",
  actionTo = "/dashboard",
}) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-5 py-2 md:min-h-[60vh] md:items-center md:justify-center md:py-10">
      {/* --- MOBILE VIEW (sesuai Figma) --- */}
      <div className="flex flex-col items-start gap-4 md:hidden">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">{title}</h1>
          <p className="text-body text-text-secondary">{message}</p>
        </div>

        <AppButton
          type="button"
          variant="primary"
          onClick={() => navigate(actionTo)}
          className="h-11 px-5"
        >
          {actionLabel}
        </AppButton>
      </div>

      {/* --- DESKTOP VIEW --- */}
      <Card className="hidden w-full max-w-md flex-col items-center gap-4 rounded-surface border border-border bg-surface p-8 text-center shadow-none md:flex">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="text-page-heading text-text-primary">{title}</h1>
          <p className="text-body text-text-secondary">{message}</p>
        </div>

        <AppButton
          type="button"
          variant="primary"
          onClick={() => navigate(actionTo)}
          className="mt-2 h-10 px-6"
        >
          {actionLabel}
        </AppButton>
      </Card>
    </div>
  );
}
