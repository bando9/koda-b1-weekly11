export function getTicketPermissions(ticket, userRoles = []) {
  const { status, approvalStatus, assignee } = ticket;
  const roles = userRoles.map((r) => String(r).toUpperCase());

  const isAgent = roles.includes("AGENT");
  const isSupervisor = roles.includes("SUPERVISOR");
  const isAdmin = roles.includes("ADMIN");
  const isStaff = isAgent || isSupervisor || isAdmin;

  const isOpen = status === "OPEN";
  const isInProgress = status === "IN_PROGRESS";
  const isOnHold = status === "PENDING";
  const isResolved = status === "RESOLVED";
  const isClosed = status === "CLOSED";
  const isAwaitingApproval = approvalStatus === "AWAITING_APPROVAL";
  const isAssigned = Boolean(assignee && assignee !== "Unassigned");

  return {
    // Navigasi back
    backLink: isSupervisor
      ? { to: "/team-tickets", label: "Team Tickets" }
      : isAgent && !roles.includes("REQUESTER")
        ? { to: "/assigned-tickets", label: "My Assigned Tickets" }
        : { to: "/my-tickets", label: "My Tickets" },

    // Aksi Requester & Supervisor
    canCancel: isOpen && (!isAgent || isSupervisor),
    canReviewResolution: !isAgent && !isSupervisor && isResolved,

    // Aksi Supervisor
    canAssignAgent: isSupervisor && isOpen && !isAssigned,
    canReassignAgent: isSupervisor && isOpen && isAssigned,

    // Aksi Agent
    canStartWorking: isAgent && isOpen,
    isStartWorkingDisabled: isAgent && isOpen && isAwaitingApproval,
    canHold: isAgent && isInProgress,
    canResolve: isAgent && isInProgress,
    canContinue: isAgent && isOnHold,

    // Conversation
    canReply: isOpen || isInProgress || isOnHold || isResolved,
    canAddInternalNote:
      isStaff && (isOpen || isInProgress || isOnHold || isResolved),

    // Visibility kartu kanan
    showPendingReasonCard: isOnHold && Boolean(ticket.pendingReason),
    showResolutionCard:
      (isResolved || isClosed) && Boolean(ticket.resolutionSummary),
  };
}

export function getTicketBanner(ticket, userRoles = []) {
  const { id, status, approvalStatus, assignee, ticketNumber } = ticket;
  const roles = userRoles.map((r) => String(r).toUpperCase());
  const isAgent = roles.includes("AGENT");
  const isSupervisor = roles.includes("SUPERVISOR");

  if (status === "CANCELLED") {
    return {
      variant: "danger",
      message: "Ticket cancelled. No further workflow actions are available.",
    };
  }

  if (
    isSupervisor &&
    status === "OPEN" &&
    assignee &&
    assignee !== "Unassigned"
  ) {
    return {
      variant: "success",
      message: `${assignee} was assigned to ${ticketNumber}. The ticket remains Open.`,
    };
  }

  if (isAgent && status === "OPEN" && approvalStatus === "AWAITING_APPROVAL") {
    return {
      variant: "warning",
      message:
        "Start Working is disabled while supervisor approval is pending.",
    };
  }

  if (status === "CLOSED") {
    return {
      variant: "success",
      message: "Resolution confirmed. This ticket is now closed.",
    };
  }

  if (
    !isAgent &&
    !isSupervisor &&
    status === "OPEN" &&
    approvalStatus === "AWAITING_APPROVAL"
  ) {
    return {
      variant: "info",
      message: `Ticket ${id} is open. Work is blocked until supervisor approval.`,
    };
  }

  if (
    !isAgent &&
    !isSupervisor &&
    status === "OPEN" &&
    approvalStatus === "NOT_REQUIRED"
  ) {
    return {
      variant: "info",
      message: `Ticket ${id} is open. IT Support will assign an agent.`,
    };
  }

  return null;
}

export function getApprovalMeta(ticket) {
  const { status, approvalStatus, approval } = ticket;

  if (status === "CANCELLED" && approvalStatus === "AWAITING_APPROVAL") {
    return "Ticket cancelled — approval no longer actionable.";
  }

  if (approvalStatus === "NOT_REQUIRED" && !approval?.decidedBy) {
    return "No approval required.";
  }

  if (approvalStatus === "AWAITING_APPROVAL") {
    return `Requested by ${approval?.requestedBy || ticket.requester} · ${approval?.requestedAt || ticket.createdAt}`;
  }

  if (approvalStatus === "REJECTED") {
    const base = `${approval?.decidedBy || "Supervisor"} · ${approval?.decidedAt || ticket.updatedAt}`;
    return approval?.reason ? `${base} · ${approval.reason}` : base;
  }

  if (approval?.decidedBy) {
    return `Decided by ${approval.decidedBy} · ${approval.decidedAt || ticket.updatedAt}`;
  }

  return null;
}

export function getCancelModalCopy(ticket) {
  if (ticket.approvalStatus === "AWAITING_APPROVAL") {
    return {
      title: `Cancel ${ticket.category || "Request"}`,
      description: `Cancel ${ticket.ticketNumber}? Its approval will no longer be actionable.`,
    };
  }

  if (ticket.category === "Asset Request") {
    return {
      title: "Cancel Laptop Request",
      description: `Cancel ${ticket.ticketNumber}? This ticket cannot be worked on after it is cancelled.`,
    };
  }

  return {
    title: "Cancel Ticket",
    description: `Cancel ${ticket.ticketNumber}? This ticket can’t be worked on after it’s cancelled.`,
  };
}

export function getTicketActionModalConfig(actionType, ticket) {
  if (actionType === "hold") {
    return {
      mode: "reason",
      title: "Hold Ticket",
      description: `Pause work on ${ticket.ticketNumber}. The requester can see the reason.`,
      label: "Pending Reason",
      placeholder: "Waiting for the requester to confirm their device details.",
      cancelLabel: "Back",
      confirmLabel: "Place On Hold",
    };
  }

  if (actionType === "resolve") {
    return {
      mode: "reason",
      title: "Resolve Ticket",
      description: `Summarize the work completed on ${ticket.ticketNumber}. The requester will be asked to confirm the resolution.`,
      label: "Resolution Summary",
      placeholder: "Akses VPN berhasil dikonfigurasi dan koneksi telah diuji.",
      cancelLabel: "Back",
      confirmLabel: "Resolve Ticket",
    };
  }

  if (actionType === "cancel") {
    const copy = getCancelModalCopy(ticket);
    return {
      ...copy,
      cancelLabel: "Back",
      confirmLabel: "Cancel Ticket",
      confirmVariant: "danger",
    };
  }

  if (actionType === "reopen") {
    return {
      title: "Reopen Ticket",
      description: `Reopen ${ticket.ticketNumber} if the issue still isn’t working. This returns it to In Progress.`,
      cancelLabel: "Back",
      confirmLabel: "Reopen Ticket",
      confirmVariant: "primary",
    };
  }

  if (actionType === "confirm") {
    return {
      title: "Confirm Resolution",
      description: `Confirm that the resolution is working. ${ticket.ticketNumber} will be closed.`,
      cancelLabel: "Back",
      confirmLabel: "Confirm Resolution",
      confirmVariant: "primary",
    };
  }

  return null;
}
