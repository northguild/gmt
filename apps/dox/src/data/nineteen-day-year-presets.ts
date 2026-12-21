/**
 * The Nineteen-Day Year's presets: a year and a day of that year each, content only. Every
 * number a description names was read from the library (the facts test checks each against
 * `dist`). A description names no body, country or feast.
 */
export interface YearPreset {
  id: string;
  label: string;
  description: string;
  year: number;
  /** The day of the year the preset opens on, counted from 1. */
  day: number;
  /** The locale the date is written in. */
  locale: string;
}

export const YEAR_PRESETS: readonly YearPreset[] = [
  {
    id: "year-183",
    label: "Year 183",
    description:
      "Day 275 of year 183 is day 9 of M15, and its ISO date is 2026-12-20.",
    year: 183,
    day: 275,
    locale: "en",
  },
  {
    id: "extra-days-4",
    label: "Four extra days",
    description:
      "Year 172 has 365 days. Its extra days are M18L, which has 4 days, from 2016-02-26 to 2016-02-29.",
    year: 172,
    day: 343,
    locale: "en",
  },
  {
    id: "extra-days-5",
    label: "Five extra days",
    description:
      "Year 174 has 366 days. Its M18L has 5 days, and the fifth is 2018-03-01.",
    year: 174,
    day: 347,
    locale: "en",
  },
  {
    id: "last-published",
    label: "Last published year",
    description:
      "Year 221 is the last year with published dates. Its last day is day 19 of M19, 2065-03-19.",
    year: 221,
    day: 365,
    locale: "en",
  },
  {
    id: "first-computed",
    label: "First computed year",
    description:
      "Year 222 is the first year the library computes. Its first day is 2065-03-20.",
    year: 222,
    day: 1,
    locale: "en",
  },
];
