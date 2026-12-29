import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatusBanner } from "@/components/shared/StatusBanner";
import {
  getTicketActionModalConfig,
  getTicketBanner,
  getTicketPermissions,
} from "./ticketRules";
import { useAuth } from "@/contexts/AuthContext";
import { ticketApi } from "@/services/ticketApi";
import { TicketDetailHeader } from "./components/TicketDetailHeader";
import { TicketStatusBanner } from "./components/TicketStatusBanner";
import { TicketDescriptionCard } from "./components/TicketDescriptionCard";
import { TicketConversationCard } from "./components/TicketConversationCard";
import { TicketActivityCard } from "./components/TicketActivityCard";
import { TicketInfoCard } from "./components/TicketInfoCard";
import { TicketApprovalCard } from "./components/TicketApprovalCard";
import { TicketPendingReasonCard } from "./components/TicketPendingReasonCard";
import { TicketResolutionCard } from "./components/TicketResolutionCard";
import { ConfirmActionModal } from "@/components/shared/ConfirmActionModal";
import { ReasonActionModal } from "@/components/shared/ReasonActionModal";
import { AssignAgentModal } from "@/components/shared/AssignAgentModal";
import { TicketPreviewBox } from "@/components/shared/TicketPreviewBox";
import { formatDateTimeWIB } from "@/lib/dateFormat";
import { normalizeAttachment, uploadErrorMessage } from "@/lib/attachments";
import { saveBlob } from "@/services/api";
import { approvalApi } from "@/services/approvalApi";

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};
function normalizeApprovalStatus(status) {
  if (!status) return "NOT_REQUIRED";
  const upper = String(status).toUpperCase();
  if (upper === "PENDING") return "AWAITING_APPROVAL";
  return upper;
}

// Pastikan field object ({ id, code, name } atau { id, fullName }) jadi string sebelum dirender React
function normalizeTicket(raw) {
  if (!raw) return null;

  return {
    ...raw,
    supportTeamId: raw.supportTeam?.id ?? raw.supportTeamId ?? null,
    category: raw.category?.name || raw.category || "—",
    supportTeam: raw.supportTeam?.name || raw.supportTeam || "—",
    requester:
      raw.requester?.fullName || raw.requester?.name || raw.requester || "—",
    assignee:
      raw.assignee?.fullName ||
      raw.assignee?.name ||
      raw.assignee ||
      "Unassigned",
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    comments: Array.isArray(raw.comments) ? raw.comments : [],
    activities: Array.isArray(raw.activities) ? raw.activities : [],
    createdAt: formatDateTimeWIB(raw.createdAt),
    updatedAt: formatDateTimeWIB(raw.updatedAt),
  };
}

function normalizeComments(raw) {
  const list = Array.isArray(raw) ? raw : raw?.content || raw?.data || [];
  return list.map((c) => ({
    id: c.id,
    author:
      c.authorFullName ||
      c.author?.fullName ||
      c.author?.name ||
      c.authorUsername ||
      c.authorName ||
      "User",
    role:
      c.authorRole ||
      c.role ||
      (c.authorUsername?.startsWith("agent")
        ? "Agent"
        : c.authorUsername?.startsWith("spv")
          ? "Supervisor"
          : c.authorUsername?.startsWith("admin")
            ? "Admin"
            : "Requester"),
    createdAt: formatDateTimeWIB(c.createdAt),
    message: c.content || c.message || c.body || "",
    isInternal: Boolean(c.isInternal ?? c.internal),
  }));
}

function normalizeActivities(raw) {
  const list = Array.isArray(raw) ? raw : raw?.content || raw?.data || [];
  return list.map((h) => ({
    id: h.id,
    label:
      h.description ||
      h.note ||
      `${h.action || h.eventType || "Updated"}${h.actor?.fullName || h.actorName ? ` · ${h.actor?.fullName || h.actorName}` : ""}`,
    // time: h.createdAt || h.timestamp || "",
    time: formatDateTimeWIB(h.createdAt || h.timestamp),
  }));
}

export function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const userRoles = user?.roles || [];
  const normalizedRoles = userRoles.map((r) => String(r).toUpperCase());
  const isAgent = normalizedRoles.includes("AGENT");
  const isSupervisor = normalizedRoles.includes("SUPERVISOR");
  const isRequester = normalizedRoles.includes("REQUESTER");
  const isStaff =
    isAgent || isSupervisor || normalizedRoles.includes("ADMIN");

  const [ticket, setTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isActionLoading, setIsActionLoading] = useState(false);

  const [activeModal, setActiveModal] = useState(null);
  const [justReopened, setJustReopened] = useState(false);

  const backTo = isSupervisor
    ? "/team-tickets"
    : isAgent
      ? "/assigned-tickets"
      : "/my-tickets";
  const backLabel = isSupervisor
    ? "Team Tickets"
    : isAgent
      ? "My Assigned Tickets"
      : "My Tickets";

  const fetchTicketData = useCallback(async () => {
    const [ticketRes, commentsRes, historiesRes, approvalRes, attachmentsRes] =
      await Promise.all([
        ticketApi.getTicketById(id),
        ticketApi.getTicketComments(id).catch(() => []),
        ticketApi.getTicketHistories(id).catch(() => []),
        approvalApi.getByTicketId(id).catch(() => null),
        ticketApi.getAttachments(id).catch(() => []),
      ]);

    // Backend sudah menyaring attachment internal note untuk REQUESTER;
    // filter ulang di sini sebagai lapisan defensif.
    const attachments = (Array.isArray(attachmentsRes) ? attachmentsRes : [])
      .map(normalizeAttachment)
      .filter((att) => isStaff || !att.internal);
    const commentAttachments = new Map();
    attachments
      .filter((att) => att.commentId != null)
      .forEach((att) => {
        const list = commentAttachments.get(att.commentId) || [];
        list.push(att);
        commentAttachments.set(att.commentId, list);
      });

    const approvalStatus = normalizeApprovalStatus(
      approvalRes?.status || ticketRes?.approvalStatus,
    );

    const approval = approvalRes
      ? {
          ...approvalRes,
          decidedBy:
            approvalRes.decidedBy?.fullName ||
            approvalRes.decidedByName ||
            approvalRes.approver?.fullName ||
            approvalRes.decidedBy ||
            null,
          decidedAt: approvalRes.decidedAt
            ? formatDateTimeWIB(approvalRes.decidedAt)
            : null,
          reason: approvalRes.reason || approvalRes.rejectionReason || null,
        }
      : null;

    return {
      ...normalizeTicket(ticketRes),
      approvalStatus,
      approval,
      attachments: attachments.filter((att) => att.commentId == null),
      comments: normalizeComments(commentsRes).map((comment) => ({
        ...comment,
        attachments: commentAttachments.get(comment.id) || [],
      })),
      activities: normalizeActivities(historiesRes),
    };
  }, [id, isStaff]);

  const fetchTicket = useCallback(async () => {
    setLoadError("");
    try {
      const merged = await fetchTicketData();
      setTicket(merged);
    } catch (err) {
      setLoadError(err?.message || "Failed to load ticket details.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchTicketData]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const merged = await fetchTicketData();
        if (!cancelled) {
          setTicket(merged);
          setLoadError("");
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err?.message || "Failed to load ticket details.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fetchTicketData]);

  const runTicketAction = async (actionFn, { onSuccess } = {}) => {
    setIsActionLoading(true);
    setActionError("");
    try {
      await actionFn();
      await fetchTicket();
      onSuccess?.();
      setActiveModal(null);
    } catch (err) {
      if (err?.status === 409) {
        setActionError(
          "Ticket was updated by another user. Latest data has been refreshed.",
        );
        await fetchTicket();
        setActiveModal(null);
      } else {
        setActionError(err?.message || "Action failed. Please try again.");
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading ticket details...
      </div>
    );
  }

  if (loadError || !ticket) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          to={backTo}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
        <StatusBanner variant="error" className="flex w-full">
          {loadError || "Ticket not found."}
        </StatusBanner>
      </div>
    );
  }

  const permissions = getTicketPermissions(ticket, userRoles);
  const banner = getTicketBanner(ticket, userRoles);
  const modalConfig = activeModal
    ? getTicketActionModalConfig(activeModal, ticket)
    : null;

  const handleConfirmModalAction = (reasonText = "") => {
    if (activeModal === "cancel") {
      runTicketAction(() =>
        ticketApi.cancelTicket(ticket.id, {
          reason: reasonText,
          version: ticket.version,
        }),
      );
    } else if (activeModal === "reopen") {
      runTicketAction(() => ticketApi.reopenTicket(ticket.id, ticket.version), {
        onSuccess: () => setJustReopened(true),
      });
    } else if (activeModal === "confirm") {
      runTicketAction(
        () => ticketApi.confirmResolution(ticket.id, ticket.version),
        { onSuccess: () => setJustReopened(false) },
      );
    } else if (activeModal === "hold") {
      runTicketAction(() =>
        ticketApi.holdTicket(ticket.id, {
          reason: reasonText,
          version: ticket.version,
        }),
      );
    } else if (activeModal === "resolve") {
      runTicketAction(() =>
        ticketApi.resolveTicket(ticket.id, {
          resolutionSummary: reasonText,
          version: ticket.version,
        }),
      );
    }
  };

  // Aksi Agent
  const handleStartWorking = () => {
    runTicketAction(() => ticketApi.startTicket(ticket.id, ticket.version));
  };

  const handleContinue = () => {
    runTicketAction(() => ticketApi.continueTicket(ticket.id, ticket.version));
  };

  // Kirim komentar lalu unggah attachment ke komentar tersebut.
  // Error komentar dilempar ke form; attachment yang ditolak dikembalikan per file.
  const handleSendReply = async (message, isInternal = false, files = []) => {
    const created = await ticketApi.addComment(ticket.id, {
      message,
      isInternal,
    });

    const failedUploads = [];
    for (const file of files) {
      try {
        await ticketApi.uploadCommentAttachment(ticket.id, created.id, file);
      } catch (err) {
        failedUploads.push(`${file.name} (${uploadErrorMessage(err)})`);
      }
    }

    await fetchTicket();
    return { failedUploads };
  };

  const handleDownloadAttachment = async (file) => {
    setActionError("");
    try {
      const { blob, filename } = await ticketApi.downloadAttachment(
        ticket.id,
        file.id,
        file.name,
      );
      saveBlob(blob, filename);
    } catch (err) {
      setActionError(
        err?.status === 403
          ? "You do not have permission to download this attachment."
          : err?.message || "Failed to download attachment.",
      );
    }
  };

  const handleAssignAgent = (agentUserId) => {
    runTicketAction(() =>
      ticketApi.assignTicket(ticket.id, {
        agentUserId,
        version: ticket.version,
      }),
    );
  };

  const ticketLabel = ticket.ticketNumber || ticket.id;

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
          to={backTo}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>

        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">
            {ticketLabel} · Ticket Detail
          </h1>
          <p className="text-body text-text-secondary">
            {justReopened
              ? "Ticket reopened."
              : "Ticket information and conversation."}
          </p>
        </div>

        {/* Summary Card */}
        <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-4 shadow-none">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-primary">{ticketLabel}</span>
            <span className="text-text-secondary">{ticket.category}</span>
          </div>

          <h2 className="text-base font-semibold text-text-primary">
            {ticket.title}
          </h2>

          <div className="flex flex-wrap items-center gap-5 pt-0.5">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-text-secondary">
                Ticket Status
              </span>
              <StatusBadge status={ticket.status} />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-text-secondary">
                Approval Status
              </span>
              <StatusBadge status={ticket.approvalStatus} />
            </div>
          </div>

          <p className="text-xs text-text-secondary">
            {PRIORITY_TEXT_MAP[ticket.priority] || ticket.priority} ·{" "}
            {ticket.assignee}
          </p>
        </Card>

        {justReopened ? (
          <div className="rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800">
            <p className="font-semibold">Ticket reopened</p>
            <p className="mt-0.5 text-xs text-emerald-700">
              {ticket.assignee && ticket.assignee !== "Unassigned"
                ? ticket.assignee
                : "Support"}{" "}
              has been notified.
            </p>
          </div>
        ) : (
          <>
            {/* Ticket Information Card */}
            <Card className="flex flex-col gap-1.5 rounded-surface border border-border bg-surface p-4 shadow-none">
              <h2 className="text-sm font-semibold text-text-primary">
                Ticket information
              </h2>
              <p className="text-xs text-text-secondary">
                Requester: {ticket.requester} · Team: {ticket.supportTeam}
              </p>
              <p className="text-xs text-text-secondary">
                Assignee: {ticket.assignee} · {ticket.createdAt}
              </p>
            </Card>

            {/* Resolution Summary Callout */}
            {(ticket.status === "RESOLVED" || ticket.status === "CLOSED") &&
              ticket.resolutionSummary && (
                <div className="rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800">
                  <p className="font-semibold">Resolution summary</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-emerald-700">
                    {ticket.resolutionSummary}
                  </p>
                </div>
              )}

            {/* Requester Resolution Buttons */}
            {isRequester && ticket.status === "RESOLVED" && (
              <div className="flex flex-col gap-2.5">
                <AppButton
                  variant="primary"
                  className="w-full"
                  disabled={isActionLoading}
                  onClick={() => setActiveModal("confirm")}
                >
                  Confirm Resolution
                </AppButton>
                <AppButton
                  variant="secondary"
                  className="w-full"
                  disabled={isActionLoading}
                  onClick={() => setActiveModal("reopen")}
                >
                  Reopen Ticket
                </AppButton>
              </div>
            )}

            {/* Description Card */}
            <Card className="flex flex-col gap-2.5 rounded-surface border border-border bg-surface p-4 shadow-none">
              <h2 className="text-sm font-semibold text-text-primary">
                Description
              </h2>
              <p className="text-xs leading-relaxed text-text-secondary">
                {ticket.description}
              </p>
              {ticket.attachments.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-1">
                  {ticket.attachments.map((file) => (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => handleDownloadAttachment(file)}
                      className="inline-flex w-fit items-center gap-1.5 text-left text-xs font-medium text-primary hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {file.name} · {file.size}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Card>

            {/* Rejection Reason Callout */}
            {ticket.approvalStatus === "REJECTED" &&
              ticket.approval?.reason && (
                <div className="rounded-control border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800">
                  <p className="font-semibold">Rejection reason</p>
                  <p className="mt-0.5 text-xs text-red-700">
                    {ticket.approval.reason}
                  </p>
                </div>
              )}

            {/* Awaiting Approval Callout */}
            {(ticket.approvalStatus === "AWAITING_APPROVAL" ||
              ticket.approvalStatus === "PENDING") && (
              <div className="rounded-control border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800">
                <p className="font-semibold">Awaiting approval</p>
                <p className="mt-0.5 text-xs text-amber-700">
                  Work can&apos;t begin until a supervisor approves this
                  request.
                </p>
              </div>
            )}

            {/* Conversation Card */}
            {(ticket.comments.length > 0 || permissions.canReply) && (
              <TicketConversationCard
                comments={ticket.comments}
                canReply={permissions.canReply}
                canAddInternalNote={permissions.canAddInternalNote}
                onSendReply={handleSendReply}
                onDownloadAttachment={handleDownloadAttachment}
              />
            )}
          </>
        )}
      </div>

      {/* --- DESKTOP VIEW --- */}
      <div className="hidden flex-col gap-6 md:flex">
        <TicketDetailHeader
          ticket={ticket}
          permissions={permissions}
          onCancel={() => setActiveModal("cancel")}
          onReopen={() => setActiveModal("reopen")}
          onConfirmResolution={() => setActiveModal("confirm")}
          onStartWorking={handleStartWorking}
          onHold={() => setActiveModal("hold")}
          onResolve={() => setActiveModal("resolve")}
          onContinue={handleContinue}
          onAssignAgent={() => setActiveModal("assign")}
        />

        <TicketStatusBanner banner={banner} />

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          {/* Kolom Kiri */}
          <div className="flex flex-col gap-6">
            <TicketDescriptionCard
              description={ticket.description}
              attachments={ticket.attachments}
              onDownloadAttachment={handleDownloadAttachment}
            />
            <TicketConversationCard
              comments={ticket.comments}
              canReply={permissions.canReply}
              canAddInternalNote={permissions.canAddInternalNote}
              onSendReply={handleSendReply}
              onDownloadAttachment={handleDownloadAttachment}
            />
            <TicketActivityCard activities={ticket.activities} />
          </div>

          {/* Kolom Kanan */}
          <div className="flex flex-col gap-6">
            <TicketInfoCard ticket={ticket} />
            <TicketApprovalCard ticket={ticket} />
            {permissions.showPendingReasonCard && (
              <TicketPendingReasonCard reason={ticket.pendingReason} />
            )}
            {permissions.showResolutionCard && (
              <TicketResolutionCard summary={ticket.resolutionSummary} />
            )}
          </div>
        </div>
      </div>

      {modalConfig && modalConfig.mode === "reason" && (
        <ReasonActionModal
          open={Boolean(activeModal)}
          onOpenChange={(open) => {
            if (!open) setActiveModal(null);
          }}
          title={modalConfig.title}
          description={modalConfig.description}
          label={modalConfig.label}
          placeholder={modalConfig.placeholder}
          cancelLabel={modalConfig.cancelLabel}
          confirmLabel={modalConfig.confirmLabel}
          onConfirm={handleConfirmModalAction}
        />
      )}

      {modalConfig && modalConfig.mode !== "reason" && (
        <ConfirmActionModal
          open={Boolean(activeModal)}
          onOpenChange={(open) => {
            if (!open) setActiveModal(null);
          }}
          title={modalConfig.title}
          description={modalConfig.description}
          cancelLabel={modalConfig.cancelLabel}
          confirmLabel={modalConfig.confirmLabel}
          confirmVariant={modalConfig.confirmVariant}
          onConfirm={() => handleConfirmModalAction()}
        >
          {activeModal === "cancel" && (
            <TicketPreviewBox
              id={ticketLabel}
              title={ticket.title}
              meta={`${ticket.supportTeam} · ${ticket.status}`}
            />
          )}
        </ConfirmActionModal>
      )}

      <AssignAgentModal
        open={activeModal === "assign"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
        ticketId={ticketLabel}
        ticketTitle={ticket.title}
        supportTeam={ticket.supportTeam}
        supportTeamId={ticket.supportTeamId}
        currentAssignee={ticket.assignee}
        onConfirm={handleAssignAgent}
      />
    </div>
  );
}
