import { useAuth } from "@/contexts/AuthContext";
import { RequesterDashboardPage } from "./RequesterDashboardPage";
import { AgentDashboardPage } from "./AgentDashboardPage";
import { SupervisorDashboardPage } from "./SupervisorDashboardPage";

export function DashboardPage() {
  const { user } = useAuth();
  const roles = (user?.roles || []).map((r) => String(r).toUpperCase());

  if (roles.includes("SUPERVISOR")) {
    return <SupervisorDashboardPage />;
  }

  if (roles.includes("AGENT") && !roles.includes("REQUESTER")) {
    return <AgentDashboardPage />;
  }

  // Default / Requester (nanti tinggal tambah SUPERVISOR & ADMIN di atas)
  return <RequesterDashboardPage />;
}
