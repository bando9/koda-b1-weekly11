// Mock data sementara sesuai screenshot agent-my-assigned-tickets.png
import { TicketListView } from "./components/TicketListView";

// Nanti tinggal diganti fetch GET /api/tickets/assigned
const MOCK_ASSIGNED_TICKETS = [
  {
    id: "KD-0502",
    title: "Permintaan akses VPN",
    category: "Access Request",
    priority: "MEDIUM",
    status: "RESOLVED",
    approvalStatus: "APPROVED",
    assignee: "Bayu",
    updatedAt: "10:00",
  },
];

export function AssignedTicketsPage() {
  return (
    <TicketListView
      title="My Assigned Tickets"
      subtitle={
        <>
          <span className="md:hidden">Tickets assigned to you.</span>
          <span className="hidden md:inline">
            Review and manage the requests assigned to you.
          </span>
        </>
      }
      tableTitle="Your assigned tickets"
      tableSubtitle="Only tickets assigned to your account."
      tickets={MOCK_ASSIGNED_TICKETS}
      showMobileFiltersButton={false}
    />
  );
}
