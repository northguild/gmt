/**
 * Lent Window Across Years' presets: eight years from a first year, the year the page opens on and
 * the two lunar dates the window runs between, content only. A label describes the window and
 * never its result; the facts test reads each preset against the library.
 */
interface LentDate {
  monthCode: string;
  day: number;
}

export interface LentPreset {
  id: string;
  label: string;
  description: string;
  firstYear: number;
  chosen: number;
  start: LentDate;
  end: LentDate;
}

/** The window the chat card seeds: day 15 of `M04` to day 15 of `M07`. */
const WINDOW = {
  start: { monthCode: "M04", day: 15 },
  end: { monthCode: "M07", day: 15 },
} as const;

export const LENT_PRESETS: readonly LentPreset[] = [
  {
    id: "from-1374",
    label: "M04 day 15 to M07 day 15, from 1374 ME",
    description:
      "Eight years from 1374, with 1377 chosen. Year 1377 has the extra month, so month 4 of that year is M03L.",
    firstYear: 1374,
    chosen: 1377,
    ...WINDOW,
  },
  {
    id: "from-1384",
    label: "M04 day 15 to M07 day 15, from 1384 ME",
    description:
      "Eight years from 1384, with 1386 chosen, a year without the extra month.",
    firstYear: 1384,
    chosen: 1386,
    ...WINDOW,
  },
  {
    id: "from-1385",
    label: "M04 day 15 to M07 day 15, from 1385 ME",
    description:
      "Eight years from 1385, with 1388 chosen, a year with the extra month and the extra day.",
    firstYear: 1385,
    chosen: 1388,
    ...WINDOW,
  },
  {
    id: "extra-month",
    label: "M03L day 15 to M07 day 15, from 1374 ME",
    description:
      "A window that starts in the extra month. A year without that month has no date to start from.",
    firstYear: 1374,
    chosen: 1377,
    start: { monthCode: "M03L", day: 15 },
    end: { monthCode: "M07", day: 15 },
  },
];
