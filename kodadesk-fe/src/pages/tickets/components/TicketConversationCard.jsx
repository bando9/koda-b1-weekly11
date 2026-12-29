import { useRef, useState } from "react";
import { Paperclip } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { AttachmentItem } from "@/components/shared/AttachmentItem";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { TicketCommentItem } from "@/components/shared/TicketCommentItem";
import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_HINT,
  formatFileSize,
  partitionAttachments,
} from "@/lib/attachments";
import { cn } from "@/lib/utils";

export function TicketConversationCard({
  comments = [],
  canReply = false,
  canAddInternalNote = false,
  onSendReply,
  onDownloadAttachment,
}) {
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState("public"); // "public" | "internal"
  const [replyText, setReplyText] = useState("");
  const [files, setFiles] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [uploadWarning, setUploadWarning] = useState("");

  const isInternal = mode === "internal";

  const addFiles = (fileList) => {
    const { valid, errors } = partitionAttachments(fileList);
    setFormError(errors.join(" "));
    if (valid.length > 0) setFiles((prev) => [...prev, ...valid]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || isSending) return;

    setIsSending(true);
    setFormError("");
    setUploadWarning("");
    try {
      const result = await onSendReply?.(replyText.trim(), isInternal, files);
      setReplyText("");
      setFiles([]);
      if (result?.failedUploads?.length) {
        setUploadWarning(
          `Comment posted, but these attachments were rejected: ${result.failedUploads.join("; ")}.`,
        );
      }
    } catch (err) {
      setFormError(err?.message || "Failed to send comment. Please try again.");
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
              author={`${comment.author} · ${comment.role} · ${comment.createdAt}`}
              message={comment.message}
            >
              {comment.attachments?.length > 0 && (
                <div className="flex flex-col gap-2 pt-2">
                  {comment.attachments.map((file) => (
                    <AttachmentItem
                      key={file.id}
                      status="uploaded"
                      fileName={file.name}
                      fileSize={file.size}
                      onDownload={() => onDownloadAttachment?.(file)}
                    />
                  ))}
                </div>
              )}
            </TicketCommentItem>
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

          {isInternal && files.length > 0 && (
            <p className="text-xs text-amber-800">
              Attachments on an internal note are visible to support staff only.
            </p>
          )}

          {files.length > 0 && (
            <div className="flex flex-col gap-2">
              {files.map((file, idx) => (
                <AttachmentItem
                  key={`${file.name}-${idx}`}
                  fileName={file.name}
                  fileSize={formatFileSize(file.size)}
                  status={isSending ? "uploading" : "ready"}
                  onRemove={() =>
                    setFiles((prev) => prev.filter((_, i) => i !== idx))
                  }
                />
              ))}
            </div>
          )}

          {formError && (
            <StatusBanner variant="error" className="flex w-full text-xs">
              {formError}
            </StatusBanner>
          )}
          {uploadWarning && (
            <StatusBanner variant="warning" className="flex w-full text-xs">
              {uploadWarning}
            </StatusBanner>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-text-secondary">{ATTACHMENT_HINT}</span>
            <div className="flex items-center justify-end gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept={ATTACHMENT_ACCEPT}
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <AppButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={isSending}
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                Attach File
              </AppButton>
              <AppButton
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSending}
                disabled={!replyText.trim()}
              >
                {isInternal ? "Add Internal Note" : "Send Reply"}
              </AppButton>
            </div>
          </div>
        </form>
      )}
    </Card>
  );
}
