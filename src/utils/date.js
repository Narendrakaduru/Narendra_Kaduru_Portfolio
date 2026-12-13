const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Convert the human-readable post dates ("August 18, 2025") to ISO strings.
 * The date is anchored at 12:00 UTC so local timezones cannot shift the day.
 * Returns undefined for unparseable values so callers can omit the attribute.
 */
export function toISOString(value) {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;

  const anchored = new Date(
    Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12)
  );
  return anchored.toISOString();
}

/** Stable `YYYY-MM-DD` value for <time dateTime>. */
export function toISODate(value) {
  const iso = toISOString(value);
  return iso ? iso.slice(0, 10) : undefined;
}

/** Normalise an ISO date back into the site's editorial display format. */
export function formatPostDate(value) {
  const iso = toISOString(value);
  if (!iso) return value;
  const date = new Date(iso);
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}
