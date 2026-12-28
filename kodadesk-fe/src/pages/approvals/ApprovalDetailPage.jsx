import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Clock, Download, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmActionModal } from "@/components/shared/ConfirmActionModal";
import { ReasonActionModal } from "@/components/shared/ReasonActionModal";
import { TicketStatusBanner } from "@/pages/tickets/components/TicketStatusBanner";
import { TicketConversationCard } from "@/pages/tickets/components/TicketConversationCard";
import { useAuth } from "@/contexts/AuthContext";
import { getApprovalBanner, getApprovalPermissions } from "./approvalRules";
import { ApprovalStatusCard } from "./components/ApprovalStatusCard";
import { TicketPreviewBox } from "@/components/shared/TicketPreviewBox";

// Mock data sementara sesuai screenshot
const MOCK_APPROVAL_DETAILS = {
  "KD-0504": {
    id: "KD-0504",
    approvalNumber: 3,
    title: "Permintaan akses ERP",
    ticketStatus: "OPEN",
    approvalStatus: "AWAITING_APPROVAL",
    priority: "MEDIUM",
    requester: "Rani",
    category: "Access Request",
    ticketType: "Service Request",
    supportTeam: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec, 09:30 WIB",
    updatedAt: "22 Dec, 09:30 WIB",
    description:
      "Saya membutuhkan akses ERP untuk memeriksa dan mencatat transaksi operasional tim.",
    attachments: [],
    comments: [],
    approval: { requestedBy: "Rani", requestedAt: "22 Dec, 09:30 WIB" },
    activities: [
      { label: "Approval requested · Rani", time: "22 Dec, 09:30 WIB" },
    ],
  },
  "KD-0503": {
    id: "KD-0503",
    approvalNumber: 2,
    title: "Permintaan laptop baru",
    ticketStatus: "OPEN",
    approvalStatus: "REJECTED",
    priority: "MEDIUM",
    requester: "Rani",
    category: "Access Request",
    ticketType: "Service Request",
    supportTeam: "IT Support",
    assignee: "Unassigned",
    createdAt: "22 Dec, 09:05 WIB",
    updatedAt: "22 Dec, 09:20 WIB",
    description:
      "Saya mengajukan permintaan laptop baru untuk menunjang pekerjaan sehari-hari.",
    attachments: [],
    comments: [],
    approval: {
      decidedBy: "Dimas",
      decidedAt: "22 Dec, 09:20 WIB",
      reason: "Laptop existing masih layak digunakan.",
    },
    activities: [
      { label: "Rejected · Dimas", time: "22 Dec 2026 · 09:20 WIB" },
      { label: "Approval requested · Rani", time: "22 Dec, 09:05 WIB" },
    ],
  },
  "KD-0502": {
    id: "KD-0502",
    approvalNumber: 1,
    title: "Permintaan akses VPN",
    ticketStatus: "RESOLVED",
    approvalStatus: "APPROVED",
    priority: "MEDIUM",
    requester: "Rani",
    category: "Access Request",
    ticketType: "Service Request",
    supportTeam: "IT Support",
    assignee: "Bayu",
    createdAt: "22 Dec, 09:00 WIB",
    updatedAt: "22 Dec, 10:00 WIB",
    description:
      "Saya membutuhkan akses VPN agar dapat terhubung ke jaringan perusahaan saat bekerja dari rumah.",
    attachments: [{ id: 1, name: "vpn-request.pdf", size: "240 KB" }],
    comments: [
      {
        id: 1,
        author: "Bayu",
        role: "Agent",
        createdAt: "22 Dec 2026, 10:00 WIB",
        message:
          "Akses VPN telah dikonfigurasi. Silakan lakukan pengecekan kembali.",
        isInternal: false,
      },
      {
        id: 2,
        author: "Bayu",
        role: "Agent",
        createdAt: "22 Dec 2026, 09:50 WIB",
        message: "Permission VPN telah diverifikasi sesuai policy internal.",
        isInternal: true,
      },
    ],
    approval: { decidedBy: "Dimas", decidedAt: "22 Dec, 09:10 WIB" },
    resolutionSummary:
      "Akses VPN berhasil dikonfigurasi dan koneksi telah diuji.",
    activities: [
      { label: "Resolved · Bayu", time: "22 Dec 2026 · 10:00 WIB" },
      { label: "Agent assigned · Dimas", time: "22 Dec 2026 · 09:15 WIB" },
      { label: "Approval approved · Dimas", time: "22 Dec 2026 · 09:10 WIB" },
      { label: "Ticket created · Rani", time: "22 Dec 2026 · 09:00 WIB" },
    ],
  },
};

const PRIORITY_TEXT_MAP = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

const TICKET_STATUS_TEXT_MAP = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  ON_HOLD: "On Hold",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export function ApprovalDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const initialRequest =
    MOCK_APPROVAL_DETAILS[id] || MOCK_APPROVAL_DETAILS["KD-0504"];
  const [request, setRequest] = useState(initialRequest);
  const [activeModal, setActiveModal] = useState(null); // "approve" | "reject" | null

  const permissions = getApprovalPermissions(request, user);
  const banner = getApprovalBanner(request, user);

  const deciderName = user?.fullName || "Dimas";

  const handleConfirmApprove = () => {
    const nowLabel = "22 Dec, 10:20 WIB";
    setRequest((prev) => ({
      ...prev,
      approvalStatus: "APPROVED",
      updatedAt: nowLabel,
      approval: { decidedBy: deciderName, decidedAt: nowLabel },
      activities: [
        { label: `Approved · ${deciderName}`, time: "22 Dec 2026 · 10:20 WIB" },
        ...prev.activities,
      ],
    }));
    setActiveModal(null);
  };

  const handleConfirmReject = (reason) => {
    const nowLabel = "22 Dec, 10:20 WIB";
    setRequest((prev) => ({
      ...prev,
      approvalStatus: "REJECTED",
      updatedAt: nowLabel,
      approval: { decidedBy: deciderName, decidedAt: nowLabel, reason },
      activities: [
        { label: `Rejected · ${deciderName}`, time: "22 Dec 2026 · 10:20 WIB" },
        ...prev.activities,
      ],
    }));
    setActiveModal(null);
  };

  const ticketStatusLabel =
    TICKET_STATUS_TEXT_MAP[request.ticketStatus] || request.ticketStatus;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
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
            {request.supportTeam} · Approval #{request.approvalNumber || 3}
          </p>
        </div>

        {/* Summary Card */}
        <Card className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-4 shadow-none">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-primary">{request.id}</span>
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
              disabled={!permissions.canApprove}
              onClick={() => setActiveModal("approve")}
            >
              Approve
            </AppButton>
            <AppButton
              variant="danger"
              className="w-full"
              onClick={() => setActiveModal("reject")}
            >
              Reject
            </AppButton>
          </div>
        ) : request.approvalStatus === "APPROVED" ? (
          <div className="rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800">
            <p className="font-semibold">Approved</p>
            <p className="mt-0.5 text-xs text-emerald-700">
              Decision recorded by {request.approval?.decidedBy || deciderName}.
              Ticket status remains {ticketStatusLabel}.
            </p>
          </div>
        ) : request.approvalStatus === "REJECTED" ? (
          <div className="rounded-control border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800">
            <p className="font-semibold">Rejected</p>
            <p className="mt-0.5 text-xs text-red-700">
              Decision recorded by {request.approval?.decidedBy || deciderName}.
              Ticket status remains {ticketStatusLabel}.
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
              APPROVAL REQUEST / {request.id}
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
                  onClick={() => setActiveModal("reject")}
                >
                  Reject
                </AppButton>
                <AppButton
                  variant="primary"
                  disabled={!permissions.canApprove}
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

              {request.attachments?.length > 0 && (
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

              <div className="flex flex-col divide-y divide-border">
                {request.activities.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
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
          id={request.id}
          title={request.title}
          meta={`${request.requester} · ${request.category} · ${request.supportTeam}`}
        />
        <p className="text-xs text-text-secondary">
          The requester will be notified. The ticket remains Open until an
          assigned agent starts work.
        </p>
      </ConfirmActionModal>

      {/* Modal Reject (menggunakan ReasonActionModal) */}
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
          id={request.id}
          title={request.title}
          meta={`${request.requester} · ${request.category} · ${request.supportTeam}`}
        />
      </ReasonActionModal>
    </div>
  );
}
