/**
 * Parse editorial date strings (for example "August 18, 2025") as UTC so the
 * rendered <time> value and sitemap lastmod do not drift by a day in positive
 * time zones.
 */
export function toDateTime(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return undefined;

  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(raw);
  const date = new Date(hasTimeZone ? raw : `${raw} UTC`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}
