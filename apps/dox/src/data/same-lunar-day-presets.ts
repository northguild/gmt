/**
 * Same Lunar Day Every Month's presets: a calendar, a year, a month code, a day number and, where
 * the number is printed twice, which of the two. The library builds the start date from them.
 * Content only.
 */
export interface SameLunarDayPreset {
  id: string;
  label: string;
  description: string;
  calendar: "tibetan" | "mongolian";
  /** The lunar start date; `null` is the reader's own today, read when the tool mounts. */
  start: {
    year: number;
    monthCode: string;
    day: number;
    repeatedDay?: "second";
  } | null;
}

/** Why the tool opens on its first preset. */
export const openingNote = "Opens on the first calendar by name.";

export const SAME_LUNAR_DAY_PRESETS: readonly SameLunarDayPreset[] = [
  {
    id: "mongolian-28-2012",
    label: "Mongolian day 28 from 2012",
    description: "Printed twice in one month and skipped in another.",
    calendar: "mongolian",
    start: { year: 2012, monthCode: "M01", day: 28 },
  },
  {
    id: "tibetan-25-2012",
    label: "Tibetan day 25 from 2012",
    description: "Skipped in one month and printed twice in another.",
    calendar: "tibetan",
    start: { year: 2012, monthCode: "M01", day: 25 },
  },
  {
    id: "tibetan-20-2025",
    label: "Tibetan day 20 from 2025",
    description:
      "One month skips the number: constrain moves to the day before.",
    calendar: "tibetan",
    start: { year: 2025, monthCode: "M01", day: 20 },
  },
  {
    id: "tibetan-30-2025",
    label: "Tibetan day 30 from 2025",
    description: "One month prints the number twice.",
    calendar: "tibetan",
    start: { year: 2025, monthCode: "M01", day: 30 },
  },
  {
    id: "tibetan-5-second-2012",
    label: "Tibetan second day 5 from 2012",
    description:
      "A start on the second of two, where reject drops every later month.",
    calendar: "tibetan",
    start: { year: 2012, monthCode: "M01", day: 5, repeatedDay: "second" },
  },
  {
    id: "today",
    label: "Today",
    description: "Today's Tibetan day, month after month.",
    calendar: "tibetan",
    start: null,
  },
];
