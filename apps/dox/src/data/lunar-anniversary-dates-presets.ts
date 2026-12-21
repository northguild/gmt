/**
 * The Lunar Anniversary Dates presets: a month code, a day and the first of the eight years.
 * Content only. A `year` of `null` is the reader's year, so a preset never ages. A description
 * names no host, engine or ICU version, and no family, religion, holiday law or country.
 */

export interface AnniversaryPreset {
  id: string;
  label: string;
  description: string;
  monthCode: string;
  day: number;
  /** `null` is the reader's year. */
  year: number | null;
}

export const ANNIVERSARY_PRESETS: readonly AnniversaryPreset[] = [
  {
    id: "eighth-month",
    label: "Day 20 of the eighth month",
    description:
      "An ordinary day of an ordinary month, and the first thing to try.",
    monthCode: "M08",
    day: 20,
    year: null,
  },
  {
    id: "new-year-2030",
    label: "New Year, 2030",
    description:
      "In 2030 the Vietnamese calendar starts its year on 2 February and the Chinese one on 3 February.",
    monthCode: "M01",
    day: 1,
    year: 2030,
  },
  {
    id: "leap-sixth",
    label: "A leap sixth month",
    description:
      "Both calendars have a leap sixth month in 2025, and neither has one in 2026.",
    monthCode: "M06L",
    day: 1,
    year: 2025,
  },
  {
    id: "day-thirty",
    label: "Day 30 of the twelfth month",
    description:
      "A twelfth month that has only 29 days has no day 30, and the two calendars do not always agree on which years those are.",
    monthCode: "M12",
    day: 30,
    year: null,
  },
];
