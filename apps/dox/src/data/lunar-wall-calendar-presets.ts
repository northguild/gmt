/**
 * The Lunar Wall Calendar presets: a month each, opened on the day that makes it worth reading.
 * Content only. Every date a description names was read from the library (the facts test checks
 * each against `dist`). `date: null` is the day the reader is in, so its description claims
 * nothing about the lunar dates in that month.
 */
export interface WallPreset {
  id: string;
  label: string;
  description: string;
  /** The ISO date the page opens on, or `null` for the reader's own day. */
  date: string | null;
}

export const WALL_PRESETS = [
  {
    id: "this-month",
    label: "This month",
    description:
      "The month you are in, with today selected. Turn on the Chinese date to see whether the two calendars agree.",
    date: null,
  },
  {
    id: "february-2007",
    label: "February 2007",
    description:
      "Tết falls on 17 February and Chinese New Year on 18 February, so the Chinese dates run a day behind.",
    date: "2007-02-17",
  },
  {
    id: "july-2025",
    label: "July 2025",
    description:
      "The leap month M06L starts on 25 July in both calendars, so the two agree on every day.",
    date: "2025-07-25",
  },
  {
    id: "february-2030",
    label: "February 2030",
    description: "Tết falls on 2 February and Chinese New Year on 3 February.",
    date: "2030-02-02",
  },
  {
    id: "march-1985",
    label: "March 1985",
    description:
      "The Vietnamese leap month M02L starts on 21 March. The Chinese calendar has no leap month then.",
    date: "1985-03-21",
  },
] as const satisfies readonly WallPreset[];
