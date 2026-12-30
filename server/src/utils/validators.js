/** Small, dependency-free validation helpers shared by the services. */

export const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

export const isValidEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** True only for real integers (rejects 1.5, "2", NaN, null). */
export const isInteger = (v) => typeof v === 'number' && Number.isInteger(v);

export const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

/** Parses a date-like string/Date; returns a Date or null when invalid. */
export function parseDate(v) {
  if (!(typeof v === 'string' || v instanceof Date)) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}
