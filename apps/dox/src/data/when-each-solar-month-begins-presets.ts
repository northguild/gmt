/** When Each Solar Month Begins' presets: one day each, chosen for what the five calendars give it. */
import { TODAY_PRESET_ID, type DatedPreset } from "../lib/dated-presets";

export const SOLAR_STARTS_PRESETS: readonly DatedPreset[] = [
  {
    id: TODAY_PRESET_ID,
    label: "Today",
    description: "Your own day, in all five.",
    date: null,
  },
  {
    id: "april-2026",
    label: "New years in April 2026",
    description: "Three new years on one day, Bengal's a day later.",
    date: "2026-04-14",
  },
  {
    id: "day-32-2026",
    label: "A day 32",
    description: "Day 32 in West Bengal, day 1 of the year in Kerala.",
    date: "2026-08-17",
  },
  {
    id: "december-2026",
    label: "24 December 2026",
    description: "Four calendars say day 9, one says day 8.",
    date: "2026-12-24",
  },
  {
    id: "april-2024",
    label: "14 April 2024",
    description: "Odisha is on day 2 when Kerala is on day 1.",
    date: "2024-04-14",
  },
  {
    id: "prediction-2027",
    label: "14 April 2027",
    description: "The first predicted day of the Nepal lane.",
    date: "2027-04-14",
  },
];
