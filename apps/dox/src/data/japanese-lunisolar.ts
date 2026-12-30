/**
 * The Japanese lunisolar calendar's facts the tools share: the
 * name of each way to number the winter of 2033-34. No value import from the library, so a
 * server template can read it before the library loads.
 */
import type { JapaneseLunisolarResolution } from "@northguild/gmt";

export const RESOLUTION_LABELS: Record<JapaneseLunisolarResolution, string> = {
  "leap-month-11": "Leap month 11",
  "leap-month-7": "Leap month 7",
  "leap-month-1": "Leap month 1",
};
