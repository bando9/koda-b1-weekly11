import { apiDownload, apiFetch } from "@/services/api";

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

export const ticketApi = {
  // Categories
  getCategories: () => apiFetch("/api/categories"),

  // Create
  createTicket: (payload) =>
    apiFetch("/api/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  uploadAttachment: (ticketId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch(`/api/tickets/${ticketId}/attachments`, {
      method: "POST",
      body: formData,
    });
  },

  uploadCommentAttachment: (ticketId, commentId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch(
      `/api/tickets/${ticketId}/comments/${commentId}/attachments`,
      { method: "POST", body: formData },
    );
  },

  // Backend hanya mengembalikan attachment yang boleh dilihat user (internal note disaring)
  getAttachments: (ticketId) => apiFetch(`/api/tickets/${ticketId}/attachments`),

  downloadAttachment: (ticketId, attachmentId, filename) =>
    apiDownload(
      `/api/tickets/${ticketId}/attachments/${attachmentId}/download`,
      filename,
    ),

  // List tickets (sesuaikan path jika MyTickets / AssignedTickets di controller kamu pakai query param)
  getMyTickets: (params = {}) =>
    apiFetch(`/api/tickets/me${toQueryString(params)}`),

  getAssignedTickets: (params = {}) =>
    apiFetch(`/api/tickets/assigned${toQueryString(params)}`),

  getTeamTickets: (params = {}) =>
    apiFetch(`/api/tickets${toQueryString(params)}`),

  // Detail & History
  getTicketById: (id) => apiFetch(`/api/tickets/${id}`),
  getTicketHistory: (id) => apiFetch(`/api/tickets/${id}/history`),

  // Semua mutasi di bawah wajib menyertakan `version` (expectedVersion) untuk Optimistic Locking
  assignTicket: (id, { agentUserId, version }) =>
    apiFetch(`/api/tickets/${id}/assign`, {
      method: "PATCH",
      body: JSON.stringify({ agentUserId, version }),
    }),

  startTicket: (id, version) =>
    apiFetch(`/api/tickets/${id}/start`, {
      method: "PATCH",
      body: JSON.stringify({ version }),
    }),

  holdTicket: (id, { reason, version }) =>
    apiFetch(`/api/tickets/${id}/hold`, {
      method: "PATCH",
      body: JSON.stringify({ reason, version }),
    }),

  continueTicket: (id, version) =>
    apiFetch(`/api/tickets/${id}/continue`, {
      method: "PATCH",
      body: JSON.stringify({ version }),
    }),

  resolveTicket: (id, { resolutionSummary, version }) =>
    apiFetch(`/api/tickets/${id}/resolve`, {
      method: "PATCH",
      body: JSON.stringify({ resolutionSummary, version }),
    }),

  reopenTicket: (id, version) =>
    apiFetch(`/api/tickets/${id}/reopen`, {
      method: "PATCH",
      body: JSON.stringify({ version }),
    }),

  confirmResolution: (id, version) =>
    apiFetch(`/api/tickets/${id}/confirm`, {
      method: "PATCH",
      body: JSON.stringify({ version }),
    }),

  cancelTicket: (id, { reason, version }) =>
    apiFetch(`/api/tickets/${id}/cancel`, {
      method: "PATCH",
      body: JSON.stringify({ reason, version }),
    }),

  // Comments
  addComment: (id, { message, isInternal = false }) =>
    apiFetch(`/api/tickets/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ content: message, isInternal }),
    }),

  // Summary count per status (scoped by role)
  getSummary: () => apiFetch("/api/tickets/summary"),

  getTicketComments: (id) => apiFetch(`/api/tickets/${id}/comments`),

  getTicketHistories: (id) => apiFetch(`/api/tickets/${id}/histories`),
};
