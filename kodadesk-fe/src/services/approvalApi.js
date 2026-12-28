import { apiFetch } from "@/services/api";

export const approvalApi = {
  // Ambil detail approval untuk suatu tiket
  getByTicketId: (ticketId) => apiFetch(`/api/tickets/${ticketId}/approval`),

  // Approve request (sesuaikan path jika controller pakai PATCH atau POST)
  approve: (ticketId, payload = {}) =>
    apiFetch(`/api/tickets/${ticketId}/approval/approve`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Reject request dengan reason
  reject: (ticketId, { reason, version }) =>
    apiFetch(`/api/tickets/${ticketId}/approval/reject`, {
      method: "POST",
      body: JSON.stringify({ reason, version }),
    }),
};
