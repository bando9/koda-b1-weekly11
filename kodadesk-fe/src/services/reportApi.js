import { apiDownload, apiFetch } from "@/services/api";

// Hanya kirim parameter yang terisi (skip "", null, "ALL")
function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "ALL") {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const reportApi = {
  // Tim yang boleh dilaporkan user (ADMIN: semua, SUPERVISOR: tim yang disupervisi)
  getScope: () => apiFetch("/api/reports/scope"),

  previewTickets: (filters = {}, { page = 1, size = 10 } = {}) =>
    apiFetch(`/api/reports/tickets${toQueryString({ ...filters, page, size })}`),

  previewApprovals: (filters = {}, { page = 1, size = 10 } = {}) =>
    apiFetch(
      `/api/reports/approvals${toQueryString({ ...filters, page, size })}`,
    ),

  exportTickets: (filters = {}) =>
    apiDownload(
      `/api/reports/tickets/export${toQueryString(filters)}`,
      "ticket-report.csv",
    ),

  exportApprovals: (filters = {}) =>
    apiDownload(
      `/api/reports/approvals/export${toQueryString(filters)}`,
      "approval-report.csv",
    ),

  // Master data untuk dropdown filter
  getCategories: () => apiFetch("/api/categories"),
  getSupportTeams: () => apiFetch("/api/support-teams"),
  getTeamMembers: (supportTeamId) =>
    apiFetch(`/api/support-team-members?supportTeamId=${supportTeamId}`),
};
