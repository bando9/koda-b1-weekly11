import { Navigate, Route, Routes } from "react-router";
import Example from "./pages/Example";
import { AuthLayout } from "./layouts/AuthLayout";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { RoleGuard } from "./components/common/RoleGuard";
import { AppLayout } from "./layouts/AppLayout";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { CreateTicketPage } from "./pages/tickets/CreateTicketPage";
import { MyTicketsPage } from "./pages/tickets/MyTicketPage";
import { TicketDetailPage } from "./pages/tickets/TicketDetailPage";
import { NotificationsPage } from "./pages/notifications/NotificationsPage";
import { RegisterCompletePage } from "./pages/auth/RegisterCompletePage";
import { AssignedTicketsPage } from "./pages/tickets/components/AssignedTicketPage";
import { ApprovalRequestsPage } from "./pages/approvals/ApprovalRequestsPage";
import { ApprovalDetailPage } from "./pages/approvals/ApprovalDetailPage";
import { TeamTicketsPage } from "./pages/tickets/TeamTicketPage";
import { UserManagementPage } from "./pages/admin/UserManagementPage";
import { UserDetailPage } from "./pages/admin/UserDetailPage";
import { AuditLogsPage } from "./pages/admin/AuditLogsPage";
import { CategoriesPage } from "./pages/admin/CategoriesPage";
import { SupportTeamDetailPage } from "./pages/admin/SupportTeamDetailPage";
import { SupportTeamsPage } from "./pages/admin/SupportTeamsPage";
import { MyProfilePage } from "./pages/profile/MyProfilePage";
import { ReportsPage } from "./pages/reports/ReportsPage";
import { AccessDeniedPage } from "./pages/errors/AccessDeniedPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/example" element={<Example />} />
      <Route path="/register/complete" element={<RegisterCompletePage />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RoleGuard />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<MyProfilePage />} />
          <Route path="/access-denied" element={<AccessDeniedPage />} />

          <Route element={<RoleGuard allowedRoles={["REQUESTER"]} />}>
            <Route path="/tickets/new" element={<CreateTicketPage />} />
            <Route path="/my-tickets" element={<MyTicketsPage />} />
          </Route>

          <Route element={<RoleGuard allowedRoles={["AGENT"]} />}>
            <Route path="/assigned-tickets" element={<AssignedTicketsPage />} />
          </Route>

          <Route element={<RoleGuard allowedRoles={["SUPERVISOR"]} />}>
            <Route path="/team-tickets" element={<TeamTicketsPage />} />
            <Route path="/approvals" element={<ApprovalRequestsPage />} />
            <Route path="/approvals/:id" element={<ApprovalDetailPage />} />
          </Route>

          <Route element={<RoleGuard allowedRoles={["ADMIN"]} />}>
            <Route path="/admin/users" element={<UserManagementPage />} />
            <Route path="/admin/users/:id" element={<UserDetailPage />} />
            <Route path="/admin/support-teams" element={<SupportTeamsPage />} />
            <Route
              path="/admin/support-teams/:id"
              element={<SupportTeamDetailPage />}
            />
            <Route path="/admin/categories" element={<CategoriesPage />} />
            <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          </Route>

          <Route element={<RoleGuard allowedRoles={["SUPERVISOR", "ADMIN"]} />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
