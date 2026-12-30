export const IST_TIMEZONE = "Asia/Kolkata";

const ISO_NO_TZ_REGEX =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

/**
 * Parses backend timestamps as UTC even when a driver or serializer omits
 * the trailing `Z` or `+00:00` offset, preventing local-time 5h30m drift.
 */
export function parseUtcDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  let normalized = value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (ISO_NO_TZ_REGEX.test(trimmed)) {
      normalized = `${trimmed.replace(" ", "T")}Z`;
    } else {
      normalized = trimmed;
    }
  }

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Formats a timestamp in Asia/Kolkata (IST) using strict 12-hour format. */
export function formatIstDateTime(value, options = {}) {
  const date = parseUtcDate(value);
  if (!date) return "";
  return date.toLocaleString("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    ...options,
  });
}

/** Formats only the calendar date in Asia/Kolkata (IST). */
export function formatIstDate(value, options = {}) {
  const date = parseUtcDate(value);
  if (!date) return "";
  return date.toLocaleDateString("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  });
}

/** Formats only the 12-hour clock time in Asia/Kolkata (IST). */
export function formatIstTime(value, options = {}) {
  const date = parseUtcDate(value);
  if (!date) return "";
  return date.toLocaleTimeString("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    ...options,
  });
}
