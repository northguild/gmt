/**
 * Skipped and Repeated Days' presets: a calendar, a year, a month code and a civil day of that
 * month by count, never an ISO date (the library builds it). Every number and date a description
 * names was read from the library (the facts test checks each). A description names no body,
 * country or feast, and uses month codes, not names.
 */
import type { PrintedDayId } from "~/lib/printed-days";

export interface SkipPreset {
  id: string;
  label: string;
  description: string;
  input: {
    calendar: PrintedDayId;
    year: number;
    month: string;
    /** The civil day of the month, counted from 1. */
    day: number;
  };
}

export const SKIP_PRESETS: readonly SkipPreset[] = [
  {
    id: "tibetan-2025-m09",
    label: "Tibetan 2025, M09",
    description:
      "Day 20 is left out, and day 30 is printed twice: 2025-11-19 and 2025-11-20.",
    input: { calendar: "tibetan", year: 2025, month: "M09", day: 19 },
  },
  {
    id: "mongolian-2025-m01",
    label: "Mongolian 2025, M01",
    description:
      "Day 1 is left out, so the year starts on day 2, which is 2025-03-01.",
    input: { calendar: "mongolian", year: 2025, month: "M01", day: 1 },
  },
  {
    id: "tibetan-2003-m09",
    label: "Tibetan 2003, M09",
    description:
      "Days 5 and 29 are left out, and day 17 is printed twice: 2003-11-10 and 2003-11-11.",
    input: { calendar: "tibetan", year: 2003, month: "M09", day: 16 },
  },
  {
    id: "tibetan-2012-m02",
    label: "Tibetan 2012, M02",
    description:
      "Two days are left out, 12 and 25, and two are printed twice, 9 and 27, in one month.",
    input: { calendar: "tibetan", year: 2012, month: "M02", day: 9 },
  },
  {
    id: "tibetan-2012-m10",
    label: "Tibetan 2012, M10",
    description: "Every number from 1 to 30 is printed once.",
    input: { calendar: "tibetan", year: 2012, month: "M10", day: 15 },
  },
];
