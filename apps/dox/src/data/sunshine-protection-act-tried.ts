/**
 * The guidance card "It has been tried before": three places that kept one time all year, drawn on
 * a shared 1965 to 2015 scale, each with its dates and the tz notes that record them. The dates are
 * the notes' own, and every position on the lane is computed from them with gmt (`diffDate`).
 */
import { diffDate } from "@northguild/gmt/plain/calculate";
import type { LaneRow } from "./clock-change-figure";
import type { KeyBlock, KeyPart } from "./clock-change-text";
import { longDate } from "./sunshine-protection-act-proposals";
import { cite } from "./sunshine-protection-act-sources";

interface TriedBefore {
  place: string;
  /** The first and last day of the stretch (`YYYY-MM-DD`). */
  from: string;
  to: string;
  /** The sentence, with its source. */
  item: KeyPart[];
}

export const TRIED_BEFORE: readonly TriedBefore[] = [
  {
    place: "United States",
    from: "1974-01-06",
    to: "1974-10-27",
    item: [
      "The United States kept daylight time all year from January 1974. It went back to standard time that October (see ",
      cite("tzNorthamerica"),
      ").",
    ],
  },
  {
    place: "United Kingdom",
    from: "1968-02-18",
    to: "1971-10-31",
    item: [
      "The United Kingdom kept its clocks one hour ahead of UTC all year, from 18 February 1968 to 31 October 1971, then went back (see ",
      cite("tzEurope"),
      ").",
    ],
  },
  {
    place: "Russia",
    from: "2011-03-27",
    to: "2014-10-26",
    item: [
      "Russia moved to permanent summer time in 2011 and to permanent winter time in 2014 (see ",
      cite("tzEurope"),
      ").",
    ],
  },
];

const SCALE_FROM = "1965-01-01";
const SCALE_TO = "2015-01-01";
const TICK_YEARS = [1965, 1975, 1985, 1995, 2005, 2015];

const days = (from: string, to: string): number => {
  const count = diffDate(from, to, "days");
  if (typeof count !== "number")
    throw new Error(`no days from ${from} to ${to}`);
  return count;
};

/** The lanes, the list of dates and the closing sentence of the card. */
export function triedBeforeBlocks(): KeyBlock[] {
  const total = days(SCALE_FROM, SCALE_TO);
  const at = (date: string): number => days(SCALE_FROM, date) / total;
  const rows: LaneRow[] = TRIED_BEFORE.map((row) => ({
    label: row.place,
    marks: [
      {
        at: at(row.from),
        span: at(row.to) - at(row.from),
        series: 1,
        label: `${row.place}: one time all year from ${longDate(row.from)} to ${longDate(row.to)}`,
      },
    ],
  }));
  return [
    {
      kind: "visual",
      visual: {
        kind: "lanes",
        label: "One time all year, 1965 to 2015",
        rows,
        ticks: TICK_YEARS.map((year) => ({
          at: at(`${year}-01-01`),
          label: String(year),
        })),
      },
    },
    { kind: "ol", items: TRIED_BEFORE.map((row) => row.item) },
    {
      kind: "p",
      parts: [
        "A 2026 review of 157 studies from 36 countries found effects in both directions by season, on limited evidence (see ",
        cite("review2026"),
        ").",
      ],
    },
  ];
}
