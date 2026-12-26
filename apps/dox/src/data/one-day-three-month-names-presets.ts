/** One Day, Three Month Names' presets: one day each, chosen for what the three reckonings give it. */
import { TODAY_PRESET_ID, type DatedPreset } from "../lib/dated-presets";

export const MONTH_NAMES_PRESETS: readonly DatedPreset[] = [
  {
    id: TODAY_PRESET_ID,
    label: "Today",
    description: "Your own day, in all three.",
    date: null,
  },
  {
    id: "dark-half-2026",
    label: "1 July 2026",
    description: "Two month names on one day.",
    date: "2026-07-01",
  },
  {
    id: "leap-month-2026",
    label: "A leap month, 1 June 2026",
    description:
      "The leap month lies inside the month it repeats, in the full-moon lane.",
    date: "2026-06-01",
  },
  {
    id: "skipped-day-2026",
    label: "A year that begins on day 2",
    description:
      "In the Shaka and full-moon counts, the year's first day is day 2.",
    date: "2026-03-20",
  },
  {
    id: "repeated-day-2025",
    label: "A day number used twice",
    description: "The second of two days with one number.",
    date: "2025-12-20",
  },
  {
    id: "year-from-kartika-2026",
    label: "A new year from Kartika",
    description: "Only one year number changes.",
    date: "2026-11-10",
  },
  {
    id: "end-of-year-2026",
    label: "The last day of Shaka 1947",
    description: "Already in Chaitra in the full-moon lane.",
    date: "2026-03-19",
  },
];
