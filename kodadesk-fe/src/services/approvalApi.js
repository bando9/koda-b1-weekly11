import { apiFetch } from "@/services/api";

function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      value !== "ALL"
    ) {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
}

// Mapping status tab frontend -> enum backend
const STATUS_MAP = {
  AWAITING_APPROVAL: "PENDING",
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
};

export const approvalApi = {
  getApprovals: (params = {}) => {
    const mapped = { ...params };
    if (mapped.status && STATUS_MAP[mapped.status]) {
      mapped.status = STATUS_MAP[mapped.status];
    }
    return apiFetch(`/api/approvals${toQueryString(mapped)}`);
  },

  getApprovalById: (id) => apiFetch(`/api/approvals/${id}`),

  approve: (id) =>
    apiFetch(`/api/approvals/${id}/approve`, {
      method: "POST",
    }),

  reject: (id, rejectionReason) =>
    apiFetch(`/api/approvals/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ rejectionReason }),
    }),
};
