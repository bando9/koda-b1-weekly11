import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function TeamSummaryCard({ team, members }) {
  const supervisorCount = members.filter(
    (m) => m.role === "SUPERVISOR" && m.status === "ACTIVE",
  ).length;
  const agentCount = members.filter(
    (m) => m.role === "AGENT" && m.status === "ACTIVE",
  ).length;

  const supervisorText = `${supervisorCount} ${
    supervisorCount === 1 ? "supervisor" : "supervisors"
  }`;
  const agentText = `${agentCount} ${agentCount === 1 ? "agent" : "agents"}`;

  return (
    <Card className="flex flex-col gap-2 rounded-surface border border-border bg-surface px-6 py-5 shadow-none">
      <div className="flex items-center gap-3">
        <h2 className="text-section-heading text-text-primary">Team summary</h2>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
            team.active
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-600",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              team.active ? "bg-emerald-600" : "bg-slate-500",
            )}
          />
          {team.active ? "Active" : "Inactive"}
        </span>
      </div>

      <p className="text-body text-text-secondary">
        {team.active
          ? "Routing is enabled for active categories."
          : "Routing is paused because this team is inactive."}{" "}
        Team members include {supervisorText} and {agentText}.
      </p>
    </Card>
  );
}
