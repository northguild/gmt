/**
 * The host's own `Temporal`, if it has one, and nothing else.
 *
 * A tool that compares GMT with the browser asks here. It never falls back to the polyfill,
 * `Intl` or stored data: with no built-in `Temporal` the answer is `null`, and the tool says so.
 * This is the one place in the site that reads `globalThis.Temporal`.
 */

/** The part of a native `Temporal.PlainDate` the comparison calls. */
interface NativePlainDate {
  withCalendar(calendar: string): { toString(): string };
}

/** The part of a native `Temporal` the comparison calls. */
export interface NativeTemporal {
  PlainDate: {
    from(fields: {
      calendar: string;
      year: number;
      monthCode: string;
      day: number;
    }): NativePlainDate;
  };
}

export function nativeTemporal(
  scope: object = globalThis,
): NativeTemporal | null {
  const found = (scope as { Temporal?: unknown }).Temporal;
  if (typeof found !== "object" || found === null) return null;
  const plainDate = (found as { PlainDate?: unknown }).PlainDate;
  return typeof (plainDate as { from?: unknown } | undefined)?.from ===
    "function"
    ? (found as NativeTemporal)
    : null;
}
