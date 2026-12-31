/**
 * The widest ISO date the library accepts for a PlainDate, in its longest form. A tool that
 * reserves the room of a date uses it as its sample, so no tool types the year range twice.
 */
export const WIDEST_DATE = "+275760-09-13";

/** The widest month code a calendar writes, a width sample for a slot and never read as data. */
export const WIDEST_MONTH_CODE = "M12L";

/** The widest annotated date a plate can hold, written in `calendar`. */
export function widestWritten(calendar: string): string {
  return `${WIDEST_DATE}[u-ca=${calendar}]`;
}

/** The leap month with the longest line: the almanac's leap 12th. */
export const WIDEST_LEAP_CODE = "M11L";
