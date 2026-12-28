import { useEffect, useState } from "react";
import { TicketListView } from "./components/TicketListView";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { ticketApi } from "@/services/ticketApi";
import { formatDateTimeWIB } from "@/lib/dateFormat";

export function AssignedTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadTickets = async () => {
      try {
        const res = await ticketApi.getAssignedTickets({ page: 0, size: 50 });
        if (cancelled) return;

        const list = Array.isArray(res) ? res : res?.content || [];
        setTickets(
          list.map((t) => ({
            ...t,
            category: t.category?.name || t.category || "—",
            supportTeam: t.supportTeam?.name || t.supportTeam || "—",
            assignee:
              t.assignee?.fullName ||
              t.assignee?.name ||
              t.assignee ||
              "Unassigned",
            updatedAt: formatDateTimeWIB(t.updatedAt),
          })),
        );
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load assigned tickets.");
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

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading assigned tickets...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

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
        tickets={tickets}
        showMobileFiltersButton={false}
      />
    </div>
  );
}
