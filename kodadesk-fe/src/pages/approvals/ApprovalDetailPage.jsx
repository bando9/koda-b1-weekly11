import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Clock, Download, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { ConfirmActionModal } from "@/components/shared/ConfirmActionModal";
import { ReasonActionModal } from "@/components/shared/ReasonActionModal";
import { TicketStatusBanner } from "@/pages/tickets/components/TicketStatusBanner";
import { TicketConversationCard } from "@/pages/tickets/components/TicketConversationCard";
import { useAuth } from "@/contexts/AuthContext";
import { ticketApi } from "@/services/ticketApi";
import { approvalApi } from "@/services/approvalApi";
import { formatDateTimeWIB } from "@/lib/dateFormat";
import { getApprovalBanner, getApprovalPermissions } from "./approvalRules";
import { ApprovalStatusCard } from "./components/ApprovalStatusCard";
import { TicketPreviewBox } from "@/components/shared/TicketPreviewBox";

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

const TICKET_STATUS_TEXT_MAP = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  PENDING: "On Hold",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

function normalizeApprovalStatus(status) {
  if (!status) return "NOT_REQUIRED";
  const upper = String(status).toUpperCase();
  if (upper === "PENDING") return "AWAITING_APPROVAL";
  return upper;
}

function normalizeApprovalDetail(ticket, approval, comments, histories) {
  const commentList = Array.isArray(comments)
    ? comments
    : comments?.content || comments?.data || [];
  const historyList = Array.isArray(histories)
    ? histories
    : histories?.content || histories?.data || [];

  const requesterName =
    ticket?.requester?.fullName ||
    ticket?.requester?.name ||
    ticket?.requester ||
    "—";

  const decidedByName =
    approval?.decidedBy?.fullName ||
    approval?.decidedByName ||
    approval?.approver?.fullName ||
    approval?.decidedBy ||
    null;

  return {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber || String(ticket.id),
    approvalNumber: approval?.id || ticket.id,
    version: ticket.version,
    approvalVersion: approval?.version ?? ticket.version,
    title: ticket.title,
    ticketStatus: ticket.status,
    approvalStatus: normalizeApprovalStatus(
      approval?.status || ticket.approvalStatus,
    ),
    priority: ticket.priority,
    requester: requesterName,
    category: ticket.category?.name || ticket.category || "—",
    ticketType: ticket.ticketType || "—",
    supportTeam: ticket.supportTeam?.name || ticket.supportTeam || "—",
    assignee:
      ticket.assignee?.fullName ||
      ticket.assignee?.name ||
      ticket.assignee ||
      "Unassigned",
    createdAt: formatDateTimeWIB(ticket.createdAt),
    updatedAt: formatDateTimeWIB(ticket.updatedAt),
    description: ticket.description || "",
    attachments: Array.isArray(ticket.attachments) ? ticket.attachments : [],
    comments: commentList.map((c) => ({
      id: c.id,
      author:
        c.authorFullName ||
        c.author?.fullName ||
        c.authorUsername ||
        c.authorName ||
        "User",
      role: c.authorRole || c.role || "User",
      createdAt: formatDateTimeWIB(c.createdAt),
      message: c.content || c.message || c.body || "",
      isInternal: Boolean(c.isInternal ?? c.internal),
    })),
    approval: {
      requestedBy: requesterName,
      requestedAt: formatDateTimeWIB(approval?.createdAt || ticket.createdAt),
      decidedBy: decidedByName,
      decidedAt: approval?.decidedAt
        ? formatDateTimeWIB(approval.decidedAt)
        : null,
      reason: approval?.reason || approval?.rejectionReason || null,
    },
    activities: historyList.map((h) => ({
      id: h.id,
      label:
        h.description ||
        h.note ||
        `${h.action || h.eventType || "Updated"}${
          h.actorFullName || h.actor?.fullName
            ? ` · ${h.actorFullName || h.actor?.fullName}`
            : ""
        }`,
      time: formatDateTimeWIB(h.createdAt || h.timestamp),
    })),
  };
}

export function ApprovalDetailPage() {
  const { id } = useParams(); // ticketId
  const navigate = useNavigate();
  const { user } = useAuth();

  const [request, setRequest] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // "approve" | "reject" | null

  const fetchApprovalData = useCallback(async () => {
    const [ticketRes, approvalRes, commentsRes, historiesRes] =
      await Promise.all([
        ticketApi.getTicketById(id),
        approvalApi.getByTicketId(id).catch(() => null),
        ticketApi.getTicketComments(id).catch(() => []),
        ticketApi.getTicketHistories(id).catch(() => []),
      ]);

    return normalizeApprovalDetail(
      ticketRes,
      approvalRes,
      commentsRes,
      historiesRes,
    );
  }, [id]);

  const reload = useCallback(async () => {
    setLoadError("");
    try {
      const merged = await fetchApprovalData();
      setRequest(merged);
    } catch (err) {
      setLoadError(err?.message || "Failed to load approval details.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchApprovalData]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const merged = await fetchApprovalData();
        if (!cancelled) {
          setRequest(merged);
          setLoadError("");
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err?.message || "Failed to load approval details.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fetchApprovalData]);

  const handleConfirmApprove = async () => {
    if (!request) return;
    setIsActionLoading(true);
    setActionError("");
    try {
      await approvalApi.approve(request.id, {
        version: request.approvalVersion,
      });
      await reload();
      setActiveModal(null);
    } catch (err) {
      setActionError(err?.message || "Failed to approve request.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleConfirmReject = async (reason) => {
    if (!request) return;
    setIsActionLoading(true);
    setActionError("");
    try {
      await approvalApi.reject(request.id, {
        reason,
        version: request.approvalVersion,
      });
      await reload();
      setActiveModal(null);
    } catch (err) {
      setActionError(err?.message || "Failed to reject request.");
    } finally {
      setIsActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading approval details...
      </div>
    );
  }

  if (loadError || !request) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          to="/approvals"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Approval Requests</span>
        </Link>
        <StatusBanner variant="error" className="flex w-full">
          {loadError || "Approval request not found."}
        </StatusBanner>
      </div>
    );
  }

  const permissions = getApprovalPermissions(request, user);
  const banner = getApprovalBanner(request, user);
  const deciderName =
    request.approval?.decidedBy || user?.fullName || "Supervisor";
  const ticketStatusLabel =
    TICKET_STATUS_TEXT_MAP[request.ticketStatus] || request.ticketStatus;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {actionError && (
        <StatusBanner variant="error" className="flex w-full">
          {actionError}
        </StatusBanner>
      )}

      {/* --- MOBILE VIEW --- */}
      <div className="flex flex-col gap-4 md:hidden">
        <Link
          to="/approvals"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Approval Requests</span>
        </Link>

        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">
            Approval Detail
          </h1>
          <p className="text-body text-text-secondary">
            {request.supportTeam} · Approval #{request.approvalNumber}
          </p>
        </div>

        {/* Summary Card */}
        <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-4 shadow-none">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-primary">
              {request.ticketNumber}
            </span>
            <span className="text-text-secondary">{request.category}</span>
          </div>

          <h2 className="text-base font-semibold text-text-primary">
            {request.title}
          </h2>

          <div className="flex flex-wrap items-center gap-5 pt-0.5">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-text-secondary">
                Ticket Status
              </span>
              <StatusBadge status={request.ticketStatus} />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-text-secondary">
                Approval Status
              </span>
              <StatusBadge status={request.approvalStatus} />
            </div>
          </div>

          <p className="text-xs text-text-secondary">
            {PRIORITY_TEXT_MAP[request.priority] || request.priority} ·{" "}
            {request.assignee}
          </p>
        </Card>

        {/* Request Description Card */}
        <Card className="flex flex-col gap-2.5 rounded-surface border border-border bg-surface p-4 shadow-none">
          <h2 className="text-sm font-semibold text-text-primary">
            Request description
          </h2>
          <p className="text-sm leading-relaxed text-text-secondary">
            {request.description}
          </p>
          <p className="text-xs text-text-secondary">
            Requested by {request.requester} · {request.createdAt}
          </p>
        </Card>

        {/* Action Buttons / Result Callout */}
        {permissions.showDecisionButtons ? (
          <div className="flex flex-col gap-2.5 pt-1">
            <AppButton
              variant="primary"
              className="w-full"
              disabled={!permissions.canApprove || isActionLoading}
              onClick={() => setActiveModal("approve")}
            >
              Approve
            </AppButton>
            <AppButton
              variant="danger"
              className="w-full"
              disabled={isActionLoading}
              onClick={() => setActiveModal("reject")}
            >
              Reject
            </AppButton>
          </div>
        ) : request.approvalStatus === "APPROVED" ? (
          <div className="rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800">
            <p className="font-semibold">Approved</p>
            <p className="mt-0.5 text-xs text-emerald-700">
              Decision recorded by {deciderName}. Ticket status remains{" "}
              {ticketStatusLabel}.
            </p>
          </div>
        ) : request.approvalStatus === "REJECTED" ? (
          <div className="rounded-control border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800">
            <p className="font-semibold">Rejected</p>
            <p className="mt-0.5 text-xs text-red-700">
              Decision recorded by {deciderName}. Ticket status remains{" "}
              {ticketStatusLabel}.
            </p>
          </div>
        ) : null}
      </div>

      {/* --- DESKTOP VIEW --- */}
      <div className="hidden flex-col gap-6 md:flex">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-wider text-primary uppercase">
              APPROVAL REQUEST / {request.ticketNumber}
            </span>
            <h1 className="text-page-heading text-text-primary">
              {request.title}
            </h1>
            <p className="text-body text-text-secondary">
              Review the request and its approval history ·{" "}
              {request.supportTeam}
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
              <span>Ticket status</span>
              <StatusBadge status={request.ticketStatus} />
              <span className="ml-1">Approval status</span>
              <StatusBadge status={request.approvalStatus} />
              <span className="ml-1">Priority</span>
              <StatusBadge status={request.priority} />
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {permissions.showDecisionButtons ? (
              <>
                <AppButton
                  variant="secondary"
                  disabled={isActionLoading}
                  onClick={() => setActiveModal("reject")}
                >
                  Reject
                </AppButton>
                <AppButton
                  variant="primary"
                  disabled={!permissions.canApprove || isActionLoading}
                  onClick={() => setActiveModal("approve")}
                >
                  Approve
                </AppButton>
              </>
            ) : (
              <AppButton
                variant="secondary"
                onClick={() => navigate("/approvals")}
              >
                Back to Requests
              </AppButton>
            )}
          </div>
        </div>

        {/* Status Banner */}
        <TicketStatusBanner banner={banner} />

        {/* Two-Column Layout */}
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          {/* Kolom Kiri */}
          <div className="flex flex-col gap-6">
            {/* Request Description Card */}
            <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-6 shadow-none">
              <h2 className="text-section-heading text-text-primary">
                Request Description
              </h2>
              <p className="text-body leading-relaxed text-text-secondary">
                {request.description}
              </p>

              {request.attachments.length > 0 && (
                <div className="flex flex-col gap-2">
                  {request.attachments.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-3 rounded-control border border-border bg-background/40 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium text-text-primary">
                          {file.name} ·{" "}
                          <span className="text-text-secondary">
                            {file.size}
                          </span>
                        </span>
                      </div>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                      >
                        <Download className="h-4 w-4" />
                        <span>Download</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Conversation (read-only untuk supervisor saat ada komentar) */}
            {permissions.showConversation && (
              <TicketConversationCard
                comments={request.comments}
                canReply={false}
                canAddInternalNote={false}
              />
            )}

            {/* Activity Card */}
            <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-6 shadow-none">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-section-heading text-text-primary">
                  Activity
                </h2>
                <p className="text-xs text-text-secondary">
                  Ticket and approval events visible to your team.
                </p>
              </div>

              {request.activities.length === 0 ? (
                <p className="text-sm text-text-secondary">
                  No activity recorded yet.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-border">
                  {request.activities.map((item, idx) => (
                    <div
                      key={item.id || `${item.label}-${idx}`}
                      className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <span className="text-sm font-medium text-text-primary">
                          {item.label}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-text-secondary">
                        {item.time}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Kolom Kanan */}
          <div className="flex flex-col gap-6">
            <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-6 shadow-none">
              <h2 className="text-section-heading text-text-primary">
                Ticket Information
              </h2>
              <div className="flex flex-col gap-2.5 text-sm">
                {[
                  ["Requester", request.requester],
                  ["Category", request.category],
                  ["Ticket type", request.ticketType],
                  ["Support team", request.supportTeam],
                  ["Assignee", request.assignee],
                  ["Created at", request.createdAt],
                  ["Last updated", request.updatedAt],
                ].map(([label, value]) => (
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
            </Card>

            <ApprovalStatusCard request={request} />
          </div>
        </div>
      </div>

      {/* Modal Approve */}
      <ConfirmActionModal
        open={activeModal === "approve"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
        title="Approve Request"
        description="Review the request before approving. This decision is final."
        cancelLabel="Cancel"
        confirmLabel="Approve Request"
        confirmVariant="primary"
        onConfirm={handleConfirmApprove}
      >
        <TicketPreviewBox
          id={request.ticketNumber}
          title={request.title}
          meta={`${request.requester} · ${request.category} · ${request.supportTeam}`}
        />
        <p className="text-xs text-text-secondary">
          The requester will be notified. The ticket remains Open until an
          assigned agent starts work.
        </p>
      </ConfirmActionModal>

      {/* Modal Reject */}
      <ReasonActionModal
        open={activeModal === "reject"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
        title="Reject Request"
        description="Tell the requester why their request cannot be approved. This decision is final."
        label="Rejection Reason"
        placeholder="Enter a reason for rejecting this request..."
        cancelLabel="Cancel"
        confirmLabel="Reject Request"
        confirmVariant="danger"
        onConfirm={handleConfirmReject}
      >
        <TicketPreviewBox
          id={request.ticketNumber}
          title={request.title}
          meta={`${request.requester} · ${request.category} · ${request.supportTeam}`}
        />
      </ReasonActionModal>
    </div>
  );
}
