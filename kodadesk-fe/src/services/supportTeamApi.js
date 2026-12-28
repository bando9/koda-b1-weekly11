import { apiFetch } from "@/services/api";

export const supportTeamApi = {
  getMembersByTeam: (supportTeamId) =>
    apiFetch(`/api/support-team-members?supportTeamId=${supportTeamId}`),
};
