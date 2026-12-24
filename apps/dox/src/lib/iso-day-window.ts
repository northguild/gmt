/**
 * The ISO days from one date to another, both ends included, and the first day of each month among
 * them. Every step is a plain library call. No DOM.
 */
import type { CalendricalLib } from "./calendrical-lib";

export interface IsoDayWindow {
  /** Every ISO date from `first` to `last`, in order. */
  dates: readonly string[];
  /** The dates of `dates` that are the first of a month. */
  monthStarts: readonly string[];
}

/** The window from `first` to `last`; empty when the library cannot measure it. */
export function isoDayWindow(
  plain: Pick<
    CalendricalLib["plain"],
    "addDate" | "diffDate" | "parseDayFromDate"
  >,
  first: string,
  last: string,
): IsoDayWindow {
  const span = plain.diffDate(first, last, "days");
  if (typeof span !== "number" || span < 0) {
    return { dates: [], monthStarts: [] };
  }
  const dates = Array.from({ length: span + 1 }, (_, i) =>
    plain.addDate(first, { days: i }),
  );
  return {
    dates,
    monthStarts: dates.filter((d) => plain.parseDayFromDate(d) === "01"),
  };
}
