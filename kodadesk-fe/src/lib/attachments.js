// Aturan attachment sisi client. Backend tetap memvalidasi ekstensi, MIME,
// signature file, dan ukuran — ini hanya untuk feedback cepat ke user.
export const ATTACHMENT_ACCEPT = ".jpg,.jpeg,.png,.pdf";
export const ATTACHMENT_HINT = "JPG, JPEG, PNG or PDF · Max 5 MB / file";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "pdf"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function formatFileSize(bytes) {
  if (typeof bytes !== "number" || Number.isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Mengembalikan pesan error, atau null jika file lolos validasi
export function validateAttachment(file) {
  const extension = file.name.includes(".")
    ? file.name.split(".").pop().toLowerCase()
    : "";
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return `"${file.name}" is not allowed. Only JPG, JPEG, PNG, or PDF files are accepted.`;
  }
  // Sebagian browser mengirim type kosong; jika ada, harus cocok
  if (file.type && !ALLOWED_TYPES.includes(file.type)) {
    return `"${file.name}" has an unsupported file type (${file.type}).`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `"${file.name}" exceeds the 5 MB limit.`;
  }
  return null;
}

// Pisahkan file valid dan pesan penolakan
export function partitionAttachments(fileList) {
  const valid = [];
  const errors = [];
  for (const file of Array.from(fileList)) {
    const error = validateAttachment(file);
    if (error) errors.push(error);
    else valid.push(file);
  }
  return { valid, errors };
}

// Pesan yang jelas untuk penolakan dari backend
export function uploadErrorMessage(err) {
  if (err?.status === 413) return "file exceeds the 5 MB limit";
  if (err?.status === 415) return err.message || "file type is not allowed";
  if (err?.status === 403) return "you are not allowed to upload here";
  return err?.message || "upload failed";
}

// Bentuk attachment dari API -> bentuk yang dipakai UI
export function normalizeAttachment(raw) {
  return {
    id: raw.id,
    commentId: raw.commentId ?? null,
    internal: Boolean(raw.internal),
    name: raw.originalFilename || raw.name || "file",
    size: formatFileSize(raw.fileSize),
    uploadedBy: raw.uploadedBy || null,
  };
}
