import { useNavigate } from "react-router";
import { Plus } from "lucide-react";
import { AppButton } from "@/components/shared/AppButton";
import { TicketListView } from "./components/TicketListView";

// Mock data sementara sesuai tampilan requester-my-tikets.png
// Nanti tinggal diganti hasil fetch GET /api/tickets/me dengan query params filter
const MOCK_TICKETS = [
  {
    id: "KD-0501",
    title: "Laptop tidak menyala",
    category: "Hardware Repair",
    priority: "HIGH",
    status: "OPEN",
    approvalStatus: "NOT_REQUIRED",
    assignee: "Unassigned",
    updatedAt: "09:00",
  },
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
  {
    id: "KD-0503",
    title: "Permintaan laptop baru",
    category: "Asset Request",
    priority: "MEDIUM",
    status: "OPEN",
    approvalStatus: "REJECTED",
    assignee: "Unassigned",
    updatedAt: "09:20",
  },
  {
    id: "KD-0504",
    title: "Permintaan akses ERP",
    category: "Access Request",
    priority: "MEDIUM",
    status: "OPEN",
    approvalStatus: "AWAITING_APPROVAL",
    assignee: "Unassigned",
    updatedAt: "09:30",
  },
];

export function MyTicketsPage() {
  const navigate = useNavigate();

  return (
    <TicketListView
      title="My Tickets"
      subtitle="Track the tickets you’ve raised."
      tableTitle="All your tickets"
      tableSubtitle="Updates on tickets you submitted."
      tickets={MOCK_TICKETS}
      onEmptyAction={() => navigate("/tickets/new")}
      headerAction={
        <AppButton
          variant="primary"
          onClick={() => navigate("/tickets/new")}
          className="h-11 w-full sm:h-10 sm:w-auto"
        >
          <Plus className="hidden h-4 w-4 sm:inline-block" aria-hidden="true" />
          <span>Create Ticket</span>
        </AppButton>
      }
    />
  );
}
