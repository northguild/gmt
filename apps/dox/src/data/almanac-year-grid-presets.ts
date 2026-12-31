import type { PrintedMonthPreset } from "~/lib/printed-month-state";

/**
 * Almanac Year Grid's presets: a calendar, a year, a month code and the printed number of the
 * chosen cell, never an ISO date (the library builds it). Every number, count and date a
 * description names was read from the library (the facts test checks each). A description names
 * no body, country or feast, and uses month codes, not names.
 */

/** Why the tool opens on its first preset. */
export const openingNote = "Opens on the first calendar by name.";

export const YEAR_GRID_PRESETS: readonly PrintedMonthPreset[] = [
  {
    id: "mongolian-2012",
    label: "Mongolian 2012",
    description:
      "A year where several marks fall a day apart from the Tibetan ones.",
    input: { calendar: "mongolian", year: 2012, month: "M02", day: 12 },
  },
  {
    id: "tibetan-2012",
    label: "Tibetan 2012",
    description: "A year of 12 months, with M02 day 12 left out.",
    input: { calendar: "tibetan", year: 2012, month: "M02", day: 12 },
  },
  {
    id: "tibetan-2024",
    label: "Tibetan 2024",
    description:
      "13 months, with M05L, the almanac's leap 6th month, above M06, and 384 days.",
    input: { calendar: "tibetan", year: 2024, month: "M05L", day: 1 },
  },
  {
    id: "mongolian-2025",
    label: "Mongolian 2025",
    description: "The first cell is left out, so the year starts on day 2.",
    input: { calendar: "mongolian", year: 2025, month: "M01", day: 1 },
  },
  {
    id: "tibetan-2000",
    label: "Tibetan 2000",
    description:
      "The year starts with the almanac's leap 1st month, code M00L.",
    input: { calendar: "tibetan", year: 2000, month: "M00L", day: 1 },
  },
];
