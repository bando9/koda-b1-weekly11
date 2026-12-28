import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Plus } from "lucide-react";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { TicketListView } from "./components/TicketListView";
import { ticketApi } from "@/services/ticketApi";

export function MyTicketsPage() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadTickets = async () => {
      try {
        const res = await ticketApi.getMyTickets();
        if (cancelled) return;
        const list = Array.isArray(res) ? res : res?.content || [];
        setTickets(list);
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load your tickets.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadTickets();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

      <TicketListView
        title="My Tickets"
        subtitle="Track the tickets you’ve raised."
        tableTitle="All your tickets"
        tableSubtitle="Updates on tickets you submitted."
        tickets={tickets}
        isLoading={isLoading}
        onEmptyAction={() => navigate("/tickets/new")}
        headerAction={
          <AppButton
            variant="primary"
            onClick={() => navigate("/tickets/new")}
            className="h-11 w-full sm:h-10 sm:w-auto"
          >
            <Plus
              className="hidden h-4 w-4 sm:inline-block"
              aria-hidden="true"
            />
            <span>Create Ticket</span>
          </AppButton>
        }
      />
    </div>
  );
}
