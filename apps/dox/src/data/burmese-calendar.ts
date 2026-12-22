/**
 * The Burmese calendar's facts the tools share: the range the library reads. No value import
 * from the library, so a server template can read it before the library loads.
 */

/** The range the library reads: case B (1217 ME), recorded in the library's oracle rows. */
export const BURMESE_RANGE = {
  first: "1855-04-15",
  last: "+275760-09-13",
  /** The first lunar year whose 1 Tagu is in range. */
  firstWholeYear: 1218,
  /** The year of `last`, minus 1. */
  lastWholeYear: 275109,
  /** The days of the longest month: 30 (M02 and every other even month; M01 has 29). */
  longestMonth: 30,
} as const;
