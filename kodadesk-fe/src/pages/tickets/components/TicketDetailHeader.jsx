import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { AppButton } from "@/components/shared/AppButton";

export function TicketDetailHeader({
  ticket,
  permissions,
  onCancel,
  onReopen,
  onConfirmResolution,
  onStartWorking,
  onHold,
  onResolve,
  onContinue,
  onAssignAgent,
}) {
  const backTo = permissions.backLink?.to || "/my-tickets";
  const backLabel = permissions.backLink?.label || "My Tickets";

  return (
    <div className="flex flex-col gap-3">
      <Link
        to={backTo}
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{backLabel}</span>
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-page-heading text-text-primary">
            {ticket.ticketNumber} / {ticket.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            <span>Ticket Status</span>
            <StatusBadge status={ticket.status} />
            <span className="ml-1">Approval Status</span>
            <StatusBadge status={ticket.approvalStatus} />
            <StatusBadge status={ticket.priority} />
          </div>
        </div>

        {/* Tombol aksi dinamis (Requester & Agent) */}
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {/* Requester */}
          {permissions.canCancel && (
            <AppButton
              variant="danger"
              onClick={onCancel}
              className="bg-red-700 text-white hover:bg-red-800"
            >
              Cancel Ticket
            </AppButton>
          )}

          {permissions.canReviewResolution && (
            <>
              <AppButton variant="secondary" onClick={onReopen}>
                Reopen
              </AppButton>
              <AppButton variant="primary" onClick={onConfirmResolution}>
                Confirm Resolution
              </AppButton>
            </>
          )}

          {/* Agent */}
          {permissions.canStartWorking && (
            <AppButton
              variant="primary"
              disabled={permissions.isStartWorkingDisabled}
              onClick={onStartWorking}
            >
              Start Working
            </AppButton>
          )}

          {permissions.canHold && (
            <AppButton variant="secondary" onClick={onHold}>
              Hold
            </AppButton>
          )}

          {permissions.canResolve && (
            <AppButton variant="primary" onClick={onResolve}>
              Resolve
            </AppButton>
          )}

          {permissions.canContinue && (
            <AppButton variant="primary" onClick={onContinue}>
              Continue
            </AppButton>
          )}

          {permissions.canAssignAgent && (
            <AppButton variant="primary" onClick={onAssignAgent}>
              Assign Agent
            </AppButton>
          )}

          {permissions.canReassignAgent && (
            <AppButton variant="primary" onClick={onAssignAgent}>
              Reassign Agent
            </AppButton>
          )}
        </div>
      </div>
    </div>
  );
}
