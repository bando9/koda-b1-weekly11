const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:9099";

export class ApiError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include", // wajib agar browser mengirim & menerima cookie
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson =
    contentType.includes("application/json") ||
    contentType.includes("application/problem+json");
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    if (response.status === 401 && path !== "/api/auth/login") {
      window.dispatchEvent(new Event("kodadesk:unauthorized"));
    }

    const message =
      data?.detail ||
      data?.message ||
      data?.title ||
      `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message, data);
  }

  return data;
}

function filenameFromDisposition(header) {
  if (!header) return null;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].replace(/"/g, ""));
    } catch {
      // fall through to the plain filename parameter
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : null;
}

// Download a file endpoint (CSV export, attachment) as a Blob. Uses the same
// cookie-based auth as apiFetch and turns ProblemDetail errors into ApiError.
export async function apiDownload(path, fallbackFilename = "download") {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event("kodadesk:unauthorized"));
    }
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("json")
      ? await response.json().catch(() => null)
      : null;
    const message =
      data?.detail ||
      data?.title ||
      `Download failed with status ${response.status}`;
    throw new ApiError(response.status, message, data);
  }

  const blob = await response.blob();
  const filename =
    filenameFromDisposition(response.headers.get("content-disposition")) ||
    fallbackFilename;
  return { blob, filename };
}

// Trigger the browser "save file" flow for a Blob.
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
