import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";

export function ApprovalStatusCard({ request }) {
  const { approvalStatus, approval, resolutionSummary } = request;
  const isPending = approvalStatus === "AWAITING_APPROVAL";

  return (
    <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-6 shadow-none">
      <div className="flex flex-col gap-2.5">
        <h2 className="text-section-heading text-text-primary">Approval</h2>
        <div>
          <StatusBadge status={approvalStatus} />
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm">
        {isPending ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">Requested by</span>
              <span className="font-medium text-text-primary">
                {approval?.requestedBy || request.requester}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">Requested at</span>
              <span className="font-medium text-text-primary">
                {approval?.requestedAt || request.requestedAt}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">Decided by</span>
              <span className="font-medium text-text-primary">
                {approval?.decidedBy || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">Decided at</span>
              <span className="font-medium text-text-primary">
                {approval?.decidedAt || "—"}
              </span>
            </div>
          </>
        )}

        {approvalStatus === "REJECTED" && approval?.reason && (
          <div className="mt-1 flex flex-col gap-1 border-t border-border pt-3">
            <span className="text-xs font-semibold text-text-primary">
              Rejection Reason
            </span>
            <p className="text-body leading-relaxed text-text-secondary">
              {approval.reason}
            </p>
          </div>
        )}

        {approvalStatus === "APPROVED" && resolutionSummary && (
          <div className="mt-1 flex flex-col gap-1 border-t border-border pt-3">
            <span className="text-xs font-semibold text-text-primary">
              Resolution Summary
            </span>
            <p className="text-body leading-relaxed text-text-secondary">
              {resolutionSummary}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
