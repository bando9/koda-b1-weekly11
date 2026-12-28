import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  getTicketActionModalConfig,
  getTicketBanner,
  getTicketPermissions,
} from "./ticketRules";
import { useAuth } from "@/contexts/AuthContext";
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

// Mock data sementara sesuai screenshot (nanti diganti GET /api/tickets/:id)
const MOCK_TICKETS_MAP = {
  "KD-0501": {
    id: "KD-0501",
    title: "Laptop tidak menyala",
    status: "OPEN",
    approvalStatus: "NOT_REQUIRED",
    priority: "HIGH",
    requester: "Rani",
    category: "Hardware Repair",
    ticketType: "Incident",
    supportTeam: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec 2026, 09:00 WIB",
    updatedAt: "22 Dec 2026, 09:15 WIB",
    description: "Laptop tidak menyala saat tombol daya ditekan.",
    attachments: [],
    comments: [],
    activities: [{ label: "Created · Rani", time: "09:00 WIB" }],
  },
  "KD-0502": {
    id: "KD-0502",
    title: "Permintaan akses VPN",
    status: "RESOLVED",
    approvalStatus: "APPROVED",
    priority: "MEDIUM",
    requester: "Rani",
    category: "Access Request",
    ticketType: "Service Request",
    supportTeam: "IT Support",
    assignee: "Bayu",
    createdAt: "22 Dec 2026, 09:00 WIB",
    updatedAt: "22 Dec 2026, 10:00 WIB",
    description:
      "Saya membutuhkan akses VPN agar dapat terhubung ke jaringan perusahaan saat bekerja dari rumah.",
    attachments: [{ id: 1, name: "vpn-request.pdf", size: "240 KB" }],
    comments: [
      {
        id: 1,
        author: "Bayu",
        role: "Agent",
        createdAt: "22 Dec 2026, 09:58 WIB",
        message:
          "Akses VPN telah dikonfigurasi. Silakan lakukan pengecekan kembali.",
        isInternal: false,
      },
    ],
    approval: { decidedBy: "Dimas", decidedAt: "22 Dec 2026, 09:10 WIB" },
    resolutionSummary:
      "Akses VPN berhasil dikonfigurasi dan koneksi telah diuji.",
    activities: [
      { label: "Created · Rani", time: "09:00 WIB" },
      { label: "Approval Approved · Dimas", time: "09:10 WIB" },
      { label: "Agent Assigned · Dimas", time: "09:15 WIB" },
      { label: "Resolved · Bayu", time: "10:00 WIB" },
    ],
  },
  "KD-0503": {
    id: "KD-0503",
    title: "Permintaan laptop baru",
    status: "OPEN",
    approvalStatus: "REJECTED",
    priority: "MEDIUM",
    requester: "Rani",
    category: "Asset Request",
    ticketType: "Service Request",
    supportTeam: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec 2026, 09:00 WIB",
    updatedAt: "22 Dec 2026, 09:15 WIB",
    description:
      "Saya mengajukan penggantian laptop untuk pekerjaan sehari-hari.",
    attachments: [],
    comments: [],
    approval: {
      decidedBy: "Dimas",
      decidedAt: "22 Dec 2026, 09:20 WIB",
      reason: "Laptop existing masih layak digunakan.",
    },
    activities: [
      { label: "Created · Rani", time: "09:00 WIB" },
      { label: "Approval Rejected · Dimas", time: "09:10 WIB" },
    ],
  },
  "KD-0504": {
    id: "KD-0504",
    title: "Permintaan akses ERP",
    status: "OPEN",
    approvalStatus: "AWAITING_APPROVAL",
    priority: "MEDIUM",
    requester: "Rani",
    category: "Access Request",
    ticketType: "Service Request",
    supportTeam: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec 2026, 09:00 WIB",
    updatedAt: "22 Dec 2026, 09:15 WIB",
    description: "Saya membutuhkan akses ERP untuk pekerjaan operasional.",
    attachments: [{ id: 2, name: "erp-access.pdf", size: "148 KB" }],
    comments: [],
    approval: { requestedBy: "Rani", requestedAt: "22 Dec 2026, 09:30 WIB" },
    activities: [{ label: "Created · Rani", time: "09:00 WIB" }],
  },
};

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

export function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const userRoles = user?.roles || [];
  const normalizedRoles = userRoles.map((r) => String(r).toUpperCase());
  const isAgent = normalizedRoles.includes("AGENT");
  const isRequester = normalizedRoles.includes("REQUESTER");

  const initialTicket = MOCK_TICKETS_MAP[id] || MOCK_TICKETS_MAP["KD-0502"];
  const [ticket, setTicket] = useState(initialTicket);
  const [activeModal, setActiveModal] = useState(null);
  const [justReopened, setJustReopened] = useState(false);

  const permissions = getTicketPermissions(ticket, userRoles);
  const banner = getTicketBanner(ticket, userRoles);
  const modalConfig = activeModal
    ? getTicketActionModalConfig(activeModal, ticket)
    : null;

  const backTo = isAgent ? "/assigned-tickets" : "/my-tickets";
  const backLabel = isAgent ? "My Assigned Tickets" : "My Tickets";

  const handleConfirmModalAction = (reasonText = "") => {
    if (activeModal === "cancel") {
      setTicket((prev) => ({ ...prev, status: "CANCELLED" }));
    } else if (activeModal === "reopen") {
      setTicket((prev) => ({ ...prev, status: "IN_PROGRESS" }));
      setJustReopened(true);
    } else if (activeModal === "confirm") {
      setTicket((prev) => ({ ...prev, status: "CLOSED" }));
      setJustReopened(false);
    } else if (activeModal === "hold") {
      setTicket((prev) => ({
        ...prev,
        status: "ON_HOLD",
        pendingReason: reasonText,
      }));
    } else if (activeModal === "resolve") {
      setTicket((prev) => ({
        ...prev,
        status: "RESOLVED",
        resolutionSummary: reasonText,
      }));
    }
    setActiveModal(null);
  };

  // Aksi Agent
  const handleStartWorking = () => {
    setTicket((prev) => ({ ...prev, status: "IN_PROGRESS" }));
  };

  const handleContinue = () => {
    setTicket((prev) => ({ ...prev, status: "IN_PROGRESS" }));
  };

  const handleSendReply = (message, isInternal = false) => {
    setTicket((prev) => ({
      ...prev,
      comments: [
        ...prev.comments,
        {
          id: Date.now(),
          author: user?.fullName || prev.assignee || prev.requester,
          role: isInternal ? "Agent" : "Requester",
          createdAt: "Just now",
          message,
          isInternal,
        },
      ],
    }));
  };

  const handleAssignAgent = (agentName) => {
    setTicket((prev) => ({
      ...prev,
      assignee: agentName,
      activities: [
        {
          label: `Agent assigned · ${user?.fullName || "Dimas"}`,
          time: "Just now",
        },
        ...prev.activities,
      ],
    }));
    setActiveModal(null);
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6">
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
            {ticket.id} · Ticket Detail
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
            <span className="font-semibold text-primary">{ticket.id}</span>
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
              {ticket.assignee !== "Unassigned" ? ticket.assignee : "Support"}{" "}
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
                  onClick={() => setActiveModal("confirm")}
                >
                  Confirm Resolution
                </AppButton>
                <AppButton
                  variant="secondary"
                  className="w-full"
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
              {ticket.attachments?.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-1">
                  {ticket.attachments.map((file) => (
                    <div
                      key={file.id}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {file.name} · {file.size}
                      </span>
                    </div>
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
            {ticket.approvalStatus === "AWAITING_APPROVAL" && (
              <div className="rounded-control border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800">
                <p className="font-semibold">Awaiting approval</p>
                <p className="mt-0.5 text-xs text-amber-700">
                  Work can&apos;t begin until a supervisor approves this
                  request.
                </p>
              </div>
            )}

            {/* Conversation Card (muncul bila ada komentar atau bisa reply) */}
            {(ticket.comments?.length > 0 || permissions.canReply) && (
              <TicketConversationCard
                comments={ticket.comments}
                canReply={permissions.canReply}
                canAddInternalNote={permissions.canAddInternalNote}
                onSendReply={handleSendReply}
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
            />
            <TicketConversationCard
              comments={ticket.comments}
              canReply={permissions.canReply}
              canAddInternalNote={permissions.canAddInternalNote}
              onSendReply={handleSendReply}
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
              id={ticket.id}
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
        ticketId={ticket.id}
        ticketTitle={ticket.title}
        supportTeam={ticket.supportTeam}
        currentAssignee={ticket.assignee}
        onConfirm={handleAssignAgent}
      />
    </div>
  );
}
