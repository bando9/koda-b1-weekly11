import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, ChevronDown, FileText, Upload } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { FormField } from "@/components/shared/FormField";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { AppButton } from "@/components/shared/AppButton";
import { AttachmentItem } from "@/components/shared/AttachmentItem";
import { ticketApi } from "@/services/ticketApi";

const TICKET_TYPES = [
  { label: "Incident", value: "INCIDENT" },
  { label: "Access Request", value: "ACCESS_REQUEST" },
  { label: "Asset Request", value: "ASSET_REQUEST" },
  { label: "Service Request", value: "SERVICE_REQUEST" },
];

const PRIORITIES = [
  { label: "Low", value: "LOW" },
  { label: "Medium", value: "MEDIUM" },
  { label: "High", value: "HIGH" },
];

const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Normalisasi field kategori agar tahan terhadap variasi nama field DTO backend
function normalizeCategories(raw) {
  const list = Array.isArray(raw) ? raw : raw?.content || raw?.data || [];
  return list.map((cat) => ({
    id: cat.id,
    name: cat.name || cat.label || "Unnamed Category",
    supportTeam:
      cat.supportTeamName ||
      cat.supportTeam?.name ||
      cat.teamName ||
      cat.team ||
      "IT Support",
    requiresApproval: Boolean(cat.requiresApproval),
  }));
}

export function CreateTicketPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [form, setForm] = useState({
    title: "",
    ticketType: "INCIDENT",
    categoryId: "",
    priority: "HIGH",
    description: "",
  });

  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState({});
  const [fileError, setFileError] = useState("");
  const [apiError, setApiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Khusus mobile: picker kategori & state sukses Ticket Created
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  // Load kategori dari backend
  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      setIsLoadingCategories(true);
      setCategoriesError("");
      try {
        const res = await ticketApi.getCategories();
        if (cancelled) return;
        const normalized = normalizeCategories(res);
        setCategories(normalized);
        if (normalized.length > 0) {
          setForm((prev) => ({
            ...prev,
            categoryId: prev.categoryId || String(normalized[0].id),
          }));
        }
      } catch (err) {
        if (!cancelled) {
          setCategoriesError(
            err?.message || "Failed to load categories from server.",
          );
        }
      } finally {
        if (!cancelled) setIsLoadingCategories(false);
      }
    };

    loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCategory = categories.find(
    (c) => String(c.id) === String(form.categoryId),
  );
  const supportTeam = selectedCategory?.supportTeam || "—";
  const requiresApproval = Boolean(selectedCategory?.requiresApproval);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (apiError) setApiError("");
  };

  const addFiles = (incomingFiles) => {
    setFileError("");
    const valid = [];

    for (const file of Array.from(incomingFiles)) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setFileError("Only JPG, JPEG, PNG, or PDF files are allowed.");
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setFileError(`"${file.name}" exceeds the 5 MB limit.`);
        continue;
      }
      valid.push(file);
    }

    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "Title / Subject is required.";
    if (!form.categoryId) nextErrors.categoryId = "Category is required.";
    if (!form.description.trim()) {
      nextErrors.description = "Description is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    setApiError("");

    try {
      const payload = {
        title: form.title.trim(),
        ticketType: form.ticketType,
        categoryId: Number(form.categoryId),
        priority: form.priority,
        description: form.description.trim(),
      };

      const created = await ticketApi.createTicket(payload);
      const ticketId = created?.id;
      const ticketLabel = created?.ticketNumber || created?.id || "New Ticket";

      // Upload attachment jika ada file yang dipilih
      let attachmentWarning = "";
      if (ticketId && files.length > 0) {
        const failedNames = [];
        for (const file of files) {
          try {
            await ticketApi.uploadAttachment(ticketId, file);
          } catch {
            failedNames.push(file.name);
          }
        }
        if (failedNames.length > 0) {
          attachmentWarning = `Ticket created, but failed to upload: ${failedNames.join(", ")}.`;
        }
      }

      setCreatedTicket({
        id: ticketId,
        label: ticketLabel,
        supportTeam:
          created?.supportTeamName || created?.supportTeam?.name || supportTeam,
        requiresApproval:
          typeof created?.requiresApproval === "boolean"
            ? created.requiresApproval
            : requiresApproval,
        attachmentWarning,
      });
    } catch (err) {
      setApiError(err?.message || "Failed to submit ticket. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- STATE SUKSES: TICKET CREATED ---
  if (createdTicket) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 py-2 md:py-10">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">
            Ticket Created
          </h1>
          <p className="text-body text-text-secondary">
            Your request was sent to {createdTicket.supportTeam}.
          </p>
        </div>

        <div className="flex flex-col gap-0.5 rounded-surface border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-800">
          <span className="text-sm font-semibold">
            Ticket {createdTicket.label} created
          </span>
          <span className="text-xs text-emerald-700">
            {createdTicket.requiresApproval
              ? "Your ticket is Open and awaiting supervisor approval."
              : "Your ticket is Open and does not require approval."}
          </span>
        </div>

        {createdTicket.attachmentWarning && (
          <StatusBanner variant="warning" className="flex w-full text-xs">
            {createdTicket.attachmentWarning}
          </StatusBanner>
        )}

        <div className="flex flex-col gap-2.5">
          <AppButton
            type="button"
            variant="primary"
            className="h-11 w-full"
            onClick={() => navigate("/my-tickets")}
          >
            View My Tickets
          </AppButton>
          <AppButton
            type="button"
            variant="secondary"
            className="h-11 w-full"
            onClick={() => navigate(`/tickets/${createdTicket.id}`)}
          >
            Open {createdTicket.label}
          </AppButton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Mobile Back Link */}
      <button
        type="button"
        onClick={() => navigate("/my-tickets")}
        className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline md:hidden"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>My Tickets</span>
      </button>

      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-page-heading text-text-primary">Create Ticket</h1>
        <p className="text-body text-text-secondary">
          <span className="md:hidden">Tell us what you need help with.</span>
          <span className="hidden md:inline">
            Tell us what you need so we can route your request to the right
            team.
          </span>
        </p>
      </div>

      {/* --- MOBILE FULLSCREEN CATEGORY PICKER --- */}
      {categoryPickerOpen && (
        <div className="fixed inset-x-0 top-topbar bottom-0 z-30 flex flex-col gap-5 overflow-y-auto bg-background p-4 md:hidden">
          <div className="flex flex-col gap-1">
            <h2 className="text-page-heading text-text-primary">Category</h2>
            <p className="text-body text-text-secondary">
              Select an active category for this ticket.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, categoryId: String(cat.id) }));
                  if (errors.categoryId) {
                    setErrors((prev) => ({ ...prev, categoryId: "" }));
                  }
                  setCategoryPickerOpen(false);
                }}
                className={cn(
                  "rounded-control border px-4 py-2.5 text-sm font-semibold transition-colors",
                  String(form.categoryId) === String(cat.id)
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-surface text-text-primary hover:bg-background",
                )}
              >
                {cat.name}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCategoryPickerOpen(false)}
              className="rounded-control border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text-primary hover:bg-background"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main 2-column layout (Desktop) / Stacked cards (Mobile) */}
      <form
        onSubmit={handleSubmit}
        className="grid items-start gap-5 md:gap-6 lg:grid-cols-[1fr_340px]"
        noValidate
      >
        {/* Left Card: Request details */}
        <Card className="flex flex-col gap-5 rounded-surface border border-border bg-surface p-5 shadow-none md:p-6">
          <h2 className="text-section-heading text-text-primary">
            Request details
          </h2>

          {categoriesError && (
            <StatusBanner variant="error" className="flex w-full">
              {categoriesError}
            </StatusBanner>
          )}

          {apiError && (
            <StatusBanner variant="error" className="flex w-full">
              {apiError}
            </StatusBanner>
          )}

          <FormField
            id="title"
            label="Title / Subject"
            type="text"
            placeholder="Laptop tidak menyala"
            value={form.title}
            onChange={handleChange("title")}
            error={errors.title}
            required
          />

          {/* Ticket Type & Category */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="ticketType"
                className="text-label font-medium text-text-primary"
              >
                Ticket Type <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <select
                  id="ticketType"
                  value={form.ticketType}
                  onChange={handleChange("ticketType")}
                  className="h-11 w-full appearance-none rounded-control border border-border bg-surface px-3.5 pr-9 text-sm text-text-primary outline-none transition-colors focus:border-primary"
                >
                  {TICKET_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="category"
                className="text-label font-medium text-text-primary"
              >
                Category <span className="text-red-600">*</span>
              </label>

              {/* Mobile: tombol buka fullscreen category picker */}
              <button
                type="button"
                disabled={isLoadingCategories || categories.length === 0}
                onClick={() => setCategoryPickerOpen(true)}
                className="flex h-11 w-full items-center justify-between rounded-control border border-border bg-surface px-3.5 text-left text-sm text-text-primary outline-none transition-colors focus:border-primary disabled:opacity-60 md:hidden"
              >
                <span>
                  {isLoadingCategories
                    ? "Loading categories..."
                    : selectedCategory?.name || "Select category"}
                </span>
                <ChevronDown
                  className="h-4 w-4 text-text-secondary"
                  aria-hidden="true"
                />
              </button>

              {/* Desktop: select biasa */}
              <div className="relative hidden md:block">
                <select
                  id="category"
                  value={form.categoryId}
                  onChange={handleChange("categoryId")}
                  disabled={isLoadingCategories || categories.length === 0}
                  className={cn(
                    "h-11 w-full appearance-none rounded-control border bg-surface px-3.5 pr-9 text-sm text-text-primary outline-none transition-colors focus:border-primary disabled:opacity-60",
                    errors.categoryId ? "border-red-500" : "border-border",
                  )}
                >
                  {isLoadingCategories ? (
                    <option value="">Loading categories...</option>
                  ) : categories.length === 0 ? (
                    <option value="">No categories available</option>
                  ) : (
                    categories.map((cat) => (
                      <option key={cat.id} value={String(cat.id)}>
                        {cat.name}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>

              {errors.categoryId && (
                <p className="text-xs text-red-600">{errors.categoryId}</p>
              )}
            </div>
          </div>

          {/* Priority & Support Team (read-only) */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="priority"
                className="text-label font-medium text-text-primary"
              >
                Priority <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <select
                  id="priority"
                  value={form.priority}
                  onChange={handleChange("priority")}
                  className="h-11 w-full appearance-none rounded-control border border-border bg-surface px-3.5 pr-9 text-sm text-text-primary outline-none transition-colors focus:border-primary"
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="supportTeam"
                className="text-label font-medium text-text-primary"
              >
                Support Team
              </label>
              <input
                id="supportTeam"
                type="text"
                value={supportTeam}
                readOnly
                disabled
                className="h-11 w-full cursor-not-allowed rounded-control border border-border bg-background px-3.5 text-sm text-text-secondary outline-none"
              />
            </div>
          </div>

          {/* Callout Approval Required (otomatis muncul sesuai kategori) */}
          {requiresApproval && (
            <div className="flex flex-col gap-0.5 rounded-surface border border-blue-200 bg-primary-soft/60 px-4 py-3 text-sm text-primary">
              <span className="font-semibold">Approval required</span>
              <span className="text-xs leading-relaxed text-primary/90">
                This request requires supervisor approval before work can begin.
              </span>
            </div>
          )}

          {/* Description (Desktop) */}
          <div className="hidden flex-col gap-1.5 md:flex">
            <label
              htmlFor="description"
              className="text-label font-medium text-text-primary"
            >
              Description <span className="text-red-600">*</span>
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Laptop tidak menyala saat tombol daya ditekan."
              value={form.description}
              onChange={handleChange("description")}
              className={cn(
                "w-full resize-y rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary",
                errors.description ? "border-red-500" : "border-border",
              )}
            />
            {errors.description && (
              <p className="text-xs text-red-600">{errors.description}</p>
            )}
          </div>

          {/* Action Buttons (Desktop) */}
          <div className="hidden items-center justify-end gap-3 pt-2 md:flex">
            <AppButton
              type="button"
              variant="secondary"
              onClick={() => navigate(-1)}
            >
              Cancel
            </AppButton>
            <AppButton
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              disabled={isLoadingCategories || categories.length === 0}
            >
              Submit Ticket
            </AppButton>
          </div>
        </Card>

        {/* --- MOBILE DESCRIPTION + OPTIONAL ATTACHMENTS CARD --- */}
        <Card className="flex flex-col gap-4 rounded-surface border border-border bg-surface p-5 shadow-none md:hidden">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="mobile-description"
              className="text-label font-medium text-text-primary"
            >
              Description <span className="text-red-600">*</span>
            </label>
            <textarea
              id="mobile-description"
              rows={3}
              placeholder="Laptop tidak merespons saat dinyalakan sejak pagi ini."
              value={form.description}
              onChange={handleChange("description")}
              className={cn(
                "w-full resize-y rounded-control border bg-background/50 px-3.5 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary",
                errors.description ? "border-red-500" : "border-border",
              )}
            />
            {errors.description && (
              <p className="text-xs text-red-600">{errors.description}</p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/40 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <FileText
                className="h-4 w-4 text-text-secondary"
                aria-hidden="true"
              />
              <span>Optional attachments</span>
            </div>
            <p className="text-xs text-text-secondary">
              JPG, JPEG, PNG or PDF · Max 5 MB / file
            </p>
            <AppButton
              type="button"
              variant="secondary"
              size="sm"
              className="w-fit"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse Files
            </AppButton>
          </div>

          {fileError && (
            <StatusBanner variant="error" className="flex w-full text-xs">
              {fileError}
            </StatusBanner>
          )}

          {files.length > 0 && (
            <div className="flex flex-col gap-2">
              {files.map((file, idx) => (
                <AttachmentItem
                  key={`${file.name}-${idx}`}
                  fileName={file.name}
                  fileSize={formatFileSize(file.size)}
                  onRemove={() => handleRemoveFile(idx)}
                />
              ))}
            </div>
          )}
        </Card>

        {/* Mobile Submit Button */}
        <AppButton
          type="submit"
          variant="primary"
          className="h-11 w-full md:hidden"
          isLoading={isSubmitting}
          disabled={isLoadingCategories || categories.length === 0}
        >
          Submit Ticket
        </AppButton>

        {/* Right Card: Attachments & Info (Desktop) */}
        <Card className="hidden flex-col gap-5 rounded-surface border border-border bg-surface p-6 shadow-none md:flex">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-section-heading text-text-primary">
              Attachments
            </h2>
            <p className="text-xs leading-relaxed text-text-secondary">
              Optional · JPG, JPEG, PNG or PDF. Maximum 5 MB per file.
            </p>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center transition-colors",
              isDragging
                ? "border-primary bg-primary-soft/50"
                : "border-border bg-background/40",
            )}
          >
            <Upload className="h-6 w-6 text-primary" aria-hidden="true" />
            <p className="text-sm font-medium text-text-primary">
              Drag and drop files here
            </p>
            <AppButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse Files
            </AppButton>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {fileError && (
            <StatusBanner variant="error" className="flex w-full text-xs">
              {fileError}
            </StatusBanner>
          )}

          {/* Selected Files Preview */}
          {files.length > 0 && (
            <div className="flex flex-col gap-2">
              {files.map((file, idx) => (
                <AttachmentItem
                  key={`${file.name}-${idx}`}
                  fileName={file.name}
                  fileSize={formatFileSize(file.size)}
                  onRemove={() => handleRemoveFile(idx)}
                />
              ))}
            </div>
          )}

          <div className="flex flex-col gap-1.5 border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-text-primary">
              What happens next?
            </h3>
            <p className="text-xs leading-relaxed text-text-secondary">
              {supportTeam !== "—" ? supportTeam : "The assigned support team"}{" "}
              receives the ticket. You’ll see updates in My Tickets and
              Notifications.
            </p>
          </div>
        </Card>
      </form>
    </div>
  );
}
