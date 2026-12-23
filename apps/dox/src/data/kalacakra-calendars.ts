/**
 * The Tibetan and Mongolian calendars' facts the tools share: the range the library reads. No
 * value import from the library, so a server template can read it before the library loads.
 */
import type { CalendarRange } from "~/lib/calendar-year-bounds";

const LAST = "+275760-09-13";

export const KALACAKRA_RANGE = {
  tibetan: {
    first: "1447-01-26",
    last: LAST,
    firstWholeYear: 1447,
    /** The year of `last`, minus 1. */
    lastWholeYear: 275738,
    /** The civil days of the longest month. */
    longestMonth: 30,
  },
  mongolian: {
    first: "1747-02-10",
    last: LAST,
    firstWholeYear: 1747,
    lastWholeYear: 275738,
    longestMonth: 30,
  },
} as const satisfies Record<"tibetan" | "mongolian", CalendarRange>;
