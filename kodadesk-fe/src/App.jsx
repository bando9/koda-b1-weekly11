import { Route, Routes } from "react-router";
import Example from "./pages/Example";
import { AuthLayout } from "./layouts/AuthLayout";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { RoleGuard } from "./components/common/RoleGuard";
import { AppLayout } from "./layouts/AppLayout";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { CreateTicketPage } from "./pages/tickets/RequesterCreateTicketPage";
import { MyTicketsPage } from "./pages/tickets/MyTicketPage";
import { TicketDetailPage } from "./pages/tickets/TicketDetailPage";
import { NotificationsPage } from "./pages/notifications/NotificationsPage";
import { RegisterCompletePage } from "./pages/auth/RegisterCompletePage";
import { AssignedTicketsPage } from "./pages/tickets/components/AssignedTicketPage";
import { ApprovalRequestsPage } from "./pages/approvals/ApprovalRequestsPage";
import { ApprovalDetailPage } from "./pages/approvals/ApprovalDetailPage";
import { TeamTicketsPage } from "./pages/tickets/TeamTicketPage";

function App() {
  return (
    <Routes>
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
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
