/**
 * The Twin Birthdays Finder's presets and its axis: content only. Every date a description names
 * was read from the library (the facts test checks each against `dist`). A description names no
 * body, country or feast beyond the two holy days.
 */
export interface TwinPreset {
  id: string;
  label: string;
  description: string;
  /** The Badíʿ year the preset opens on. */
  year: number;
  /** The weekend of the work calendar, as ISO weekday numbers written `6,7`. */
  weekend: string;
  /** The locale the two dates are written in. */
  locale: string;
}

export const TWIN_PRESETS: readonly TwinPreset[] = [
  {
    id: "year-183",
    label: "Year 183",
    description:
      "In year 183 the two days are 2026-11-10 and 2026-11-11, and a calendar with these two holidays is closed on both.",
    year: 183,
    weekend: "6,7",
    locale: "en",
  },
  {
    id: "crosses-month",
    label: "Across a month code",
    description:
      "In year 181 the first day is M12 19 and the second is M13 1, so the pair crosses a month code.",
    year: 181,
    weekend: "6,7",
    locale: "en",
  },
  {
    id: "friday-weekend",
    label: "Friday and Saturday weekend",
    description:
      "In year 184 the first day is 2027-10-30, a Saturday, so a Friday and Saturday weekend already closes it.",
    year: 184,
    weekend: "5,6",
    locale: "en",
  },
  {
    id: "last-published",
    label: "Last published year",
    description:
      "Year 221 is the last year with published dates. Its first day is 2064-11-10.",
    year: 221,
    weekend: "6,7",
    locale: "en",
  },
  {
    id: "first-computed",
    label: "First computed year",
    description:
      "Year 222 is the first year the library computes. Its first day is 2065-10-30.",
    year: 222,
    weekend: "6,7",
    locale: "en",
  },
];

/**
 * The axis every lane is drawn on: it starts on `start` (month and day) of the lane's ISO year
 * and runs `days` days. A test checks that all the library's pairs fall inside it. If a year ever
 * falls outside, the axis widens here, never for one lane.
 */
export const TWIN_AXIS = {
  start: "10-10",
  days: 41,
  /** The labelled ticks: days from the start, with the date they fall on as `MM-DD`. */
  ticks: [
    { offset: 0, label: "10-10" },
    { offset: 10, label: "10-20" },
    { offset: 20, label: "10-30" },
    { offset: 30, label: "11-09" },
    { offset: 41, label: "11-20" },
  ],
} as const;

/** Lanes drawn each side of the chosen year. */
/** The day of an ISO year that sits after both holy days of the year before, and before those of the year after: its Badíʿ year is the one whose two days fall in that ISO year. */
export const PROBE_DAY = "11-01";

export const TWIN_LANES_EACH_SIDE = 4;
