/**
 * The host's own `Temporal`, if it has one, and nothing else.
 *
 * A tool that compares GMT with the browser asks here. It never falls back to the polyfill,
 * `Intl` or stored data: with no built-in `Temporal` the answer is `null`, and the tool says so.
 * This is the one place in the site that reads `globalThis.Temporal`.
 */

/** What a comparison says where the host has no `Temporal`, and where its call throws. */
export const NO_NATIVE_TEXT = "This browser has no built-in Temporal";
export const NATIVE_REFUSED_TEXT = "refused";

/** What a native `PlainDate` in a calendar says, as far as the comparisons read it. */
interface NativeCalendarDate {
  toString(): string;
  year?: number;
  monthCode?: string;
  day?: number;
  /** `undefined` for a calendar with no eras. */
  era?: string | undefined;
  eraYear?: number | undefined;
}

/** The part of a native `Temporal.PlainDate` the comparison calls. */
interface NativePlainDate {
  withCalendar(calendar: string): NativeCalendarDate;
}

/** The field bag `PlainDate.from` reads. */
export interface NativeFields {
  calendar: string;
  year: number;
  monthCode: string;
  day: number;
}

/** The part of a native `Temporal` the comparison calls. */
export interface NativeTemporal {
  PlainDate: { from(item: NativeFields | string): NativePlainDate };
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
