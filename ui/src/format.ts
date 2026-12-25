export type Tone = "positive" | "warning" | "negative" | "muted";

/** Dates in the page's language, English, day first. */
const DATE: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };

export function fmtDate(unix: number): string {
  return new Date(unix * 1000).toLocaleDateString("en-GB", DATE);
}

/** Days left for an expiry (Unix seconds), as the legacy page words it. */
export function expiry(
  unix: number | null | undefined,
  long = false,
): { text: string; tone: Tone } {
  if (!unix) return { text: "Expiry unknown", tone: "muted" };
  const s = unix - Date.now() / 1000;
  if (s <= 0) return { text: "Expired", tone: "negative" };
  const days = Math.floor(s / 86400);
  const hours = Math.max(1, Math.floor(s / 3600));
  if (long || days > 60) return { text: `Until ${fmtDate(unix)}`, tone: "muted" };
  if (days < 1) {
    return { text: `Expires in ${hours} hour${hours === 1 ? "" : "s"}`, tone: "warning" };
  }
  return {
    text: `Expires in ${days} day${days === 1 ? "" : "s"}`,
    tone: days <= 2 ? "warning" : "muted",
  };
}

export function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : "";
}

export function fmtSize(b: number | null | undefined): string {
  if (!b) return "";
  return b >= 1e9
    ? `${(b / 1e9).toFixed(1)} GB`
    : b >= 1e6
      ? `${(b / 1e6).toFixed(1)} MB`
      : `${Math.max(1, Math.round(b / 1e3))} KB`;
}

export function fmtDay(text: string): string {
  if (!text) return "";
  const t = Date.parse(text);
  return Number.isNaN(t) ? text : new Date(t).toLocaleDateString("en-GB", DATE);
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function agoText(unix: number | null | undefined): string {
  if (!unix) return "";
  const s = Math.max(0, Date.now() / 1000 - unix);
  if (s < 90) return "just now";
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 129600) return `${Math.round(s / 3600)} h ago`;
  return fmtDate(unix);
}

export const mbText = (bytes: number | null | undefined): string =>
  bytes == null ? "" : ` (${Math.round(bytes / 1e6)} MB)`;
