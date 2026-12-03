export const SAVED_CATEGORIES = [
  { key: "places", label: "Places & addresses" },
  { key: "bookings", label: "Bookings & tickets" },
  { key: "documents", label: "Documents" },
  { key: "ideas", label: "Ideas" },
  { key: "shopping", label: "Shopping" },
  { key: "reading", label: "Reading & watching" },
  { key: "other", label: "Other" },
] as const;

export const TITLE_MAX = 120;
export const BODY_MAX = 2000;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  csv: "text/csv",
  zip: "application/zip",
};

export const FILE_ACCEPT =
  "image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip";

export type FileKind =
  | "image"
  | "pdf"
  | "doc"
  | "sheet"
  | "slides"
  | "text"
  | "zip"
  | "file";

export function categoryLabel(key: string) {
  return SAVED_CATEGORIES.find((c) => c.key === key)?.label ?? "Other";
}

export function extOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function fileKind(name: string, type: string | null): FileKind {
  const ext = extOf(name);
  if (type?.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "gif", "heic"].includes(ext)) {
    return "image";
  }
  if (ext === "pdf") return "pdf";
  if (ext === "doc" || ext === "docx") return "doc";
  if (ext === "xls" || ext === "xlsx" || ext === "csv") return "sheet";
  if (ext === "ppt" || ext === "pptx") return "slides";
  if (ext === "txt") return "text";
  if (ext === "zip") return "zip";
  return "file";
}

export function normalizeUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;

  const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;

  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function domainOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function formatSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}