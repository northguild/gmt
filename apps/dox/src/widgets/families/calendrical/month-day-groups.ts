/**
 * What several lettered sources gave one month, grouped by date. It holds no markup, so a module
 * that reads dates can use it without loading the chart that draws them.
 */

/** What one source gave a month. */
export interface SourceDay {
  letter: string;
  /** The ISO date of the month's first day, `""` where the source gives none. */
  start: string;
  /** `"refused"` where the source could not be asked. */
  status?: string;
}

/** One distinct date of a month and the letters of the sources that start there. */
export interface DayGroup {
  iso: string;
  /** Its days after the month's earliest start. */
  at: number;
  letters: string[];
}

/** The sources that start on each distinct date, earliest first. `apart` counts days. */
export function groupDays(
  sources: readonly SourceDay[],
  apart: (from: string, to: string) => number,
): DayGroup[] {
  const dated = sources.filter((s) => s.start !== "");
  /* ISO dates of four-digit years sort as text. */
  const dates = [...new Set(dated.map((s) => s.start))].sort();
  return dates.map((iso, i) => ({
    iso,
    at: i === 0 ? 0 : apart(dates[0]!, iso),
    letters: dated.filter((s) => s.start === iso).map((s) => s.letter),
  }));
}
