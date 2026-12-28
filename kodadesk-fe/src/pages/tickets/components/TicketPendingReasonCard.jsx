import { Card } from "@/components/ui/card";

export function TicketPendingReasonCard({ reason }) {
  if (!reason) return null;

  return (
    <Card className="flex flex-col gap-2 rounded-surface border border-border bg-surface p-6 shadow-none">
      <h2 className="text-section-heading text-text-primary">Pending reason</h2>
      <p className="text-body leading-relaxed text-text-secondary">{reason}</p>
    </Card>
  );
}
