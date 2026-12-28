export function TicketPreviewBox({ id, title, meta }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-control border border-border bg-background/60 px-4 py-3">
      <span className="text-xs font-semibold text-primary">{id}</span>
      <span className="text-sm font-semibold text-text-primary">{title}</span>
      {meta && <span className="text-xs text-text-secondary">{meta}</span>}
    </div>
  );
}
