import { useState } from "react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { TicketCommentItem } from "@/components/shared/TicketCommentItem";
import { cn } from "@/lib/utils";

export function TicketConversationCard({
  comments = [],
  canReply = false,
  canAddInternalNote = false,
  onSendReply,
}) {
  const [mode, setMode] = useState("public"); // "public" | "internal"
  const [replyText, setReplyText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const isInternal = mode === "internal";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    setIsSending(true);
    try {
      await onSendReply?.(replyText.trim(), isInternal);
      setReplyText("");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-6 shadow-none">
      <h2 className="text-section-heading text-text-primary">Conversation</h2>

      {comments.length === 0 ? (
        <p className="text-body text-text-secondary">No public replies yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {comments.map((comment) => (
            <TicketCommentItem
              key={comment.id}
              variant={comment.isInternal ? "internal" : "public"}
              author={
                comment.isInternal
                  ? "Internal note — visible to authorized staff"
                  : `${comment.author} · ${comment.role} · ${comment.createdAt}`
              }
              message={
                comment.isInternal
                  ? `${comment.author} · ${comment.message}`
                  : comment.message
              }
            />
          ))}
        </div>
      )}

      {canReply && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 pt-2">
          {/* Tab Switcher: Public Reply / Internal Note */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("public")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                !isInternal
                  ? "text-primary"
                  : "border border-border text-text-primary hover:bg-background",
              )}
            >
              Public Reply
            </button>

            {canAddInternalNote && (
              <button
                type="button"
                onClick={() => setMode("internal")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  isInternal
                    ? "text-primary"
                    : "border border-border text-text-primary hover:bg-background",
                )}
              >
                Internal Note
              </button>
            )}
          </div>

          <textarea
            rows={2}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={
              isInternal
                ? "Write an internal note (visible to authorized staff)..."
                : "Write a public reply..."
            }
            className={cn(
              "w-full resize-y rounded-control border px-3.5 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary",
              isInternal
                ? "border-amber-200 bg-amber-50 focus:border-amber-400"
                : "border-border bg-surface focus:border-primary",
            )}
          />

          <div className="flex items-center justify-end gap-2.5">
            <AppButton type="button" variant="secondary" size="sm">
              Attach File
            </AppButton>
            <AppButton
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSending}
            >
              {isInternal ? "Add Internal Note" : "Send Reply"}
            </AppButton>
          </div>
        </form>
      )}
    </Card>
  );
}
