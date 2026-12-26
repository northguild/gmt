/** The Days Before New Year's presets: an ISO year each. */

interface DaysPreset {
  id: string;
  label: string;
  description: string;
  year: string;
}

export const CUSTOM_PRESET_ID = "custom";

/** The first one is what the tool opens on. */
export const DAYS_PRESETS: readonly [DaysPreset, ...DaysPreset[]] = [
  {
    id: "with-leap-day",
    label: "2024, with a leap day",
    description: "Fasli adds a day before its new year.",
    year: "2024",
  },
  {
    id: "without-leap-day",
    label: "2026, without one",
    description: "All three end the year with the same number of days.",
    year: "2026",
  },
  {
    id: "century-2000",
    label: "2000, a century year with one",
    description: "A year ending in 00 with 29 February.",
    year: "2000",
  },
  {
    id: "century-2100",
    label: "2100, a century year without one",
    description: "A year ending in 00 without 29 February.",
    year: "2100",
  },
];
