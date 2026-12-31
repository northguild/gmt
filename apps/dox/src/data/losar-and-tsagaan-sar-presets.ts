/**
 * The pair of calendars Losar and Tsagaan Sar compares, and its presets. Each preset is one
 * chosen year; the window of years shown is set around it. The first is what the page opens on.
 */
import type { LunarPair } from "~/lib/lunar-calendars";

export const PAIR = ["tibetan", "mongolian"] as const satisfies LunarPair;

export interface LosarPreset {
  id: string;
  label: string;
  year: number;
  description: string;
}

export const LOSAR_PRESETS: readonly [LosarPreset, ...LosarPreset[]] = [
  {
    id: "same-day",
    label: "2026, the same day",
    year: 2026,
    description: "Both New Years fall on 18 February 2026.",
  },
  {
    id: "one-day-apart",
    label: "2025, one day apart",
    year: 2025,
    description: "Losar on 28 February 2025, Tsagaan Sar on 1 March.",
  },
  {
    id: "month-apart",
    label: "2022, a month apart",
    year: 2022,
    description: "Losar on 3 March 2022, Tsagaan Sar on 2 February.",
  },
  {
    id: "leap-first",
    label: "2006, a leap month first",
    year: 2006,
    description:
      "Tsagaan Sar opens the almanac's leap 1st month, code M00L, on 30 January 2006; Losar is about a month later.",
  },
];
