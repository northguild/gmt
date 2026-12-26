/** The Bikram Sambat Date Check's presets: each gives one side of a date, never both. */

interface BikramPreset {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  /** A Bikram Sambat date, or an ISO date. */
  readonly input:
    | { readonly year: string; readonly month: string; readonly day: string }
    | { readonly date: string };
}

export const CUSTOM_PRESET_ID = "custom";

export const BIKRAM_PRESETS: readonly BikramPreset[] = [
  {
    id: "document-2083",
    label: "A date on a document",
    description: "9 Poush 2083, read as an ISO date",
    input: { year: "2083", month: "M09", day: "9" },
  },
  {
    id: "day-32-2083",
    label: "A 32nd day",
    description: "32 Ashadh 2083: a month of 32 days",
    input: { year: "2083", month: "M03", day: "32" },
  },
  {
    id: "no-day-32-2083",
    label: "A day that does not exist",
    description: "32 Shrawan 2083: the month has 31 days",
    input: { year: "2083", month: "M04", day: "32" },
  },
  {
    id: "short-month-2035",
    label: "A 29-day month with a published start",
    description: "Magh 2035 has 29 days",
    input: { date: "1979-01-15" },
  },
  {
    id: "unofficial-tables-2062",
    label: "Where unofficial tables differ",
    description: "The first day of Jestha 2062",
    input: { date: "2005-05-15" },
  },
  {
    id: "leap-year-2081",
    label: "Day 366",
    description: "The last day of the 366-day year 2081",
    input: { date: "2025-04-13" },
  },
  {
    id: "prediction-2084",
    label: "The first predicted day",
    description: "1 Vaishakh 2084",
    input: { date: "2027-04-14" },
  },
];
