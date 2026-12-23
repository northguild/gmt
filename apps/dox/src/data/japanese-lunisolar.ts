/**
 * The Japanese lunisolar calendar's facts the tools share: the range the library reads and the
 * name of each way to number the winter of 2033-34. No value import from the library, so a
 * server template can read it before the library loads.
 */
import type { JapaneseLunisolarResolution } from "@northguild/gmt";

export const JAPANESE_RANGE = {
  first: "1888-02-12",
  last: "2103-02-06",
  /** The ISO year of `first`, and the first lunar year. */
  firstYear: 1888,
  /** The ISO year of `last`. The last lunar year is the one before, and ends there. */
  lastYear: 2103,
} as const;

export const RESOLUTION_LABELS: Record<JapaneseLunisolarResolution, string> = {
  "leap-month-11": "Leap month 11",
  "leap-month-7": "Leap month 7",
  "leap-month-1": "Leap month 1",
};
