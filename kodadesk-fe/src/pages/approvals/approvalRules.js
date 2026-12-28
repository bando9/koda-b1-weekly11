export function getApprovalPermissions(request, currentUser) {
  const isPending = request.approvalStatus === "AWAITING_APPROVAL";
  const currentName = (
    currentUser?.fullName ||
    currentUser?.username ||
    ""
  ).toLowerCase();
  const requesterName = (request.requester || "").toLowerCase();

  // Blokir self-approval (contoh pada spv-approval-detail-self-approval-blocked.png)
  const isSelfApproval =
    isPending && currentName && currentName === requesterName;

  return {
    isPending,
    isSelfApproval,
    showDecisionButtons: isPending,
    canApprove: isPending && !isSelfApproval,
    canReject: isPending,
    showBackButton: !isPending,
    showConversation:
      (request.comments && request.comments.length > 0) ||
      request.ticketStatus === "RESOLVED",
  };
}

export function getApprovalBanner(request, currentUser) {
  const { approvalStatus } = request;
  const currentName = (
    currentUser?.fullName ||
    currentUser?.username ||
    ""
  ).toLowerCase();
  const requesterName = (request.requester || "").toLowerCase();
  const isSelfApproval =
    approvalStatus === "AWAITING_APPROVAL" &&
    currentName &&
    currentName === requesterName;

  if (isSelfApproval) {
    return {
      variant: "warning",
      message: "You cannot approve a request you submitted.",
    };
  }

  if (approvalStatus === "APPROVED" && request.ticketStatus === "OPEN") {
    return {
      variant: "success",
      message:
        "Request approved. The ticket remains Open until an assigned agent starts work.",
    };
  }

  if (approvalStatus === "REJECTED") {
    return {
      variant: "warning",
      message: "Request rejected. The ticket remains Open; work cannot begin.",
    };
  }

  return null;
}
