/**
 * New Year Inside Tagu's presets: a lunar year and a day counted from M01 1 each, content only.
 * Every number a description names was read from the library (the facts test checks each against
 * `dist`). A description names no body, country or feast, and uses month codes, not names.
 */
export interface YearPreset {
  id: string;
  label: string;
  description: string;
  year: number;
  /** The day the cursor opens on, counted from M01 1 of the year. */
  day: number;
}

export const YEAR_PRESETS: readonly YearPreset[] = [
  {
    id: "printed-1385",
    label: "16 April 2024",
    description:
      "The library reads 2024-04-16 as year 1386, M01 8. The year printed on that day is still 1385.",
    year: 1386,
    day: 8,
  },
  {
    id: "new-year-in-m02",
    label: "New Year in M02",
    description:
      "In year 1380 the printed year changes on 2018-04-17, which is M02 3: a month after M01 1.",
    year: 1380,
    day: 32,
  },
  {
    id: "long-year",
    label: "A 385-day year",
    description:
      "Year 1388 has 385 days. Its first 30 days still print the old year, and its New Year is 2026-04-17.",
    year: 1388,
    day: 31,
  },
];
