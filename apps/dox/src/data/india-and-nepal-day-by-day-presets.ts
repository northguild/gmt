/**
 * India and Nepal, Day by Day's presets: one day each, chosen for what the two calendars print on
 * it. There is no "today": the range of one calendar ends, and the tool opens on a day it reads.
 */
import type { DatedPreset } from "../lib/dated-presets";

export const INDIA_NEPAL_PRESETS: readonly DatedPreset[] = [
  {
    id: "differs-2025",
    label: "A new month, in Nepal only",
    description: "India repeats dark 15 while Nepal starts a new month.",
    date: "2025-12-20",
  },
  {
    id: "differs-2026",
    label: "A day India skips",
    description: "India skips bright 1 and Nepal does not.",
    date: "2026-06-16",
  },
  {
    id: "both-skip-2026",
    label: "A day both skip",
    description: "Both skip bright 1, so both agree.",
    date: "2026-03-20",
  },
  {
    id: "leap-month-2026",
    label: "A leap month starts",
    description: "A leap month starts in both on one day.",
    date: "2026-05-17",
  },
  {
    id: "year-without-length-2028",
    label: "The last day of the range",
    description: "A year of Nepal Sambat whose length is not known.",
    date: "2028-10-18",
  },
  {
    id: "prediction-2027",
    label: "The first predicted day",
    description: "Nepal's days are predictions from this day on.",
    date: "2027-04-14",
  },
];

/** The preset the tool opens with. */
export const INDIA_NEPAL_DEFAULT = INDIA_NEPAL_PRESETS[0]!;

/** The ISO years the range of Nepal Sambat touches: one lane and one page each. */
export const INDIA_NEPAL_YEARS: readonly string[] = [
  "2025",
  "2026",
  "2027",
  "2028",
];
