/**
 * Mengubah ISO timestamp UTC menjadi format WIB yang mudah dibaca.
 * Contoh: "2026-12-28T13:55:35.325924Z" -> "28 Dec 2026, 20:55 WIB"
 */
export function formatDateTimeWIB(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const formatted = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);

  return `${formatted} WIB`;
}

/**
 * Format tanggal saja (tanpa jam).
 * Contoh: "2026-12-28T13:55:35.325924Z" -> "28 Dec 2026"
 */
export function formatDateWIB(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}
