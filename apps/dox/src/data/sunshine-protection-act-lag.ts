/**
 * The Sunshine Protection Act page's lag figure, under "If the clocks stop changing": how long a
 * rule change takes to reach a tz release, and the separate copies it must then reach. The dates
 * are cited (`data/tz-update-lag.ts`); the counts of days are computed (`updateLag`). The wording
 * is dated and tense-free, and it names no law.
 */
import type { LagCounts } from "../lib/clock-change-implications";
import type { KeyPart } from "./clock-change-text";
import type {
  FigureVisual,
  ImplicationFigure,
  LaneMark,
  LaneRow,
} from "./clock-change-figure";
import { plural } from "~/lib/plural";
import { dataSource, tzData } from "./clock-change-implication-text";
import { longDate } from "./sunshine-protection-act-proposals";
import { cite, tzRelease } from "./sunshine-protection-act-sources";
import { TZ_UPDATE_LAG, type TzUpdateLagRow } from "./tz-update-lag";

/** The words of the lanes' key and of the plates under each page, one set of three. */
const LAG_KEY = {
  release: "Decision to tz release",
  after: "tz release to first changed clock day",
  before: "First changed clock day before the tz release",
} as const;

type LagPage = Extract<FigureVisual, { kind: "pages" }>["pages"][number];

export type LagFacts = TzUpdateLagRow & LagCounts;

export interface LagConfig {
  rows: readonly TzUpdateLagRow[];
}

export const US_LAG: LagConfig = {
  rows: TZ_UPDATE_LAG,
};

/** `3 days after the decision`, `the same day as the decision`, `2 days before it`. */
export function span(days: number, anchor: string): string {
  if (days === 0) return `the same day as ${anchor}`;
  return `${plural(Math.abs(days), "day")} ${days > 0 ? "after" : "before"} ${anchor}`;
}

const sign = (days: number): string => (days > 0 ? `+${days}` : String(days));

/** A bar between two day counts (from the decision day), on the lane's shared scale. */
function bar(
  from: number,
  to: number,
  scale: (days: number) => number,
  mark: Pick<LaneMark, "series" | "pattern" | "label">,
): LaneMark {
  const start = Math.min(from, to);
  const width = Math.abs(to - from);
  return {
    at: scale(start),
    ...(width === 0 ? {} : { span: scale(start + width) - scale(start) }),
    ...mark,
  };
}

/** The id of a place's lane, which its page names to mark it. */
const rowId = (index: number): string => `lag-${index}`;

function laneRow(
  row: LagFacts,
  index: number,
  scale: (days: number) => number,
): LaneRow {
  const release = row.decisionToRelease;
  const clocks = row.decisionToClocks;
  const late = row.releaseToClocks < 0;
  return {
    label: row.place,
    row: rowId(index),
    marks: [
      bar(0, release, scale, {
        series: 1,
        label: `${row.place}: decided ${longDate(row.decided)}, tz release ${row.release} came ${span(release, "the decision")}`,
      }),
      bar(release, clocks, scale, {
        series: late ? 3 : 2,
        pattern: late ? "cross" : "hatch",
        label: late
          ? `${row.place}: the first changed clock day came ${plural(-row.releaseToClocks, "day")} before the release`
          : `${row.place}: the first changed clock day came ${span(row.releaseToClocks, "the release")}`,
      }),
    ],
  };
}

/** The lanes' scale: days from the decision, over the widest span the rows reach. */
function lanes(rows: readonly LagFacts[]): {
  rows: LaneRow[];
  ticks: { at: number; label: string }[];
} {
  const days = rows.flatMap((row) => [
    0,
    row.decisionToRelease,
    row.decisionToClocks,
  ]);
  const low = Math.min(...days);
  const high = Math.max(...days);
  const scale = (value: number): number =>
    high === low ? 0 : (value - low) / (high - low);
  const ticks = [{ at: scale(0), label: "decision day" }];
  if (high > 0) ticks.push({ at: scale(high), label: `${sign(high)} days` });
  if (low < 0) ticks.push({ at: scale(low), label: `${sign(low)} days` });
  return { rows: rows.map((row, index) => laneRow(row, index, scale)), ticks };
}

function rowCells(row: LagFacts): KeyPart[][] {
  return [
    [
      row.place,
      ...(row.tookEffect === undefined
        ? []
        : [` (took effect ${longDate(row.tookEffect)})`]),
    ],
    [longDate(row.decided)],
    [`${row.release}, ${longDate(row.released)}`],
    [longDate(row.clocksDiffer)],
    [sign(row.decisionToRelease)],
    [sign(row.releaseToClocks)],
    [sign(row.decisionToClocks)],
    [{ link: row.research.text, href: row.research.href }],
  ];
}

const days = (count: number): string =>
  `${sign(count)} ${Math.abs(count) === 1 ? "day" : "days"}`;

/** One place's page: its three counts as plates, then its three dated events in order. */
function pageOf(row: LagFacts, index: number): LagPage {
  const late = row.releaseToClocks < 0;
  return {
    label: row.place,
    row: rowId(index),
    visuals: [
      {
        kind: "plates",
        label: row.place,
        plates: [
          {
            caption: LAG_KEY.release,
            value: days(row.decisionToRelease),
            lines: [],
            series: 1,
          },
          {
            caption: late ? LAG_KEY.before : LAG_KEY.after,
            value: days(row.releaseToClocks),
            lines: [],
            series: late ? 3 : 2,
          },
          {
            caption: "Decision to first changed clock day",
            value: days(row.decisionToClocks),
            lines: [],
            series: "none",
          },
        ],
      },
    ],
    blocks: [
      {
        kind: "ol",
        items: [
          [`${longDate(row.decided)}: the decision was published.`],
          [
            `${longDate(row.released)}: tz release ${row.release} came out with the change.`,
          ],
          [
            `${longDate(row.clocksDiffer)}: the first day clocks differ from the old rules${row.tookEffect === undefined ? "" : `; the change took effect ${longDate(row.tookEffect)}`}.`,
          ],
        ],
      },
      {
        kind: "p",
        parts: [
          "See the ",
          { link: row.research.text, href: row.research.href },
          ".",
        ],
      },
    ],
  };
}

export function lagFigure(
  rows: readonly LagFacts[],
  facts: { tz: string; icu: string },
): ImplicationFigure {
  const lead = Math.max(...rows.map((row) => row.releaseToClocks));
  const late = Math.min(...rows.map((row) => row.releaseToClocks));
  const releaseWord =
    late < 0
      ? ` from ${plural(lead, "day")} before the first changed clock day to ${plural(-late, "day")} after it.`
      : `, at least ${plural(late, "day")} before the first changed clock day.`;
  return {
    id: "sunshine-impl-lag",
    heading: "How fast a rule change reaches tz",
    takeaway: [
      { strong: "A tz release comes" },
      `${releaseWord} Each device then has to install it.`,
    ],
    visuals: [
      {
        kind: "lanes",
        label: "Days from the decision",
        id: "sunshine-impl-lag-lanes",
        ...lanes(rows),
        key: [
          { series: 1, words: LAG_KEY.release },
          { series: 2, pattern: "hatch", words: LAG_KEY.after },
          { series: 3, pattern: "cross", words: LAG_KEY.before },
        ],
      },
      {
        kind: "pages",
        label: "One place at a time",
        drives: "sunshine-impl-lag-lanes",
        pages: rows.map(pageOf),
        twin: {
          kind: "table",
          caption:
            "Days between the decision, the tz release and the first changed clock day",
          columns: [
            { header: "Place" },
            { header: "Decided" },
            { header: "tz release" },
            { header: "Clocks differ" },
            { header: "Decision to release", align: "end", numeric: true },
            { header: "Release to clocks", align: "end", numeric: true },
            { header: "Decision to clocks", align: "end", numeric: true },
            { header: "Source" },
          ],
          rows: rows.map(rowCells),
        },
      },
    ],
    details: [
      {
        kind: "p",
        parts: [
          "The tz maintainers ask for a year’s notice (see ",
          cite("tzLink"),
          "). In 2022 a Mexican law ended daylight time in most of the country, and Chihuahua moved to UTC−6 all year on 30 October 2022, two days after the law was published. The tz database records this in ",
          cite("tzNews"),
          " and ",
          cite("tzNorthamerica"),
          ".",
        ],
      },
      {
        kind: "p",
        parts: [
          "The national proposal starts on the day it becomes law. It sets no later start date, so it gives no notice period (see ",
          cite("lawNational"),
          ").",
        ],
      },
      {
        kind: "p",
        parts: [
          "A release is only the source. Each copy a change must reach is separate: browsers and Node (",
          cite("icuTzData"),
          "), Java (",
          cite("javaTzUpdater"),
          "), Windows’ own time-zone registry (",
          cite("windowsDst"),
          ") and the operating-system packages (",
          cite("debianTzdata"),
          "). See the ",
          cite("lagCopies"),
          ".",
        ],
      },
    ],
    sources: [
      ...dataSource(tzRelease(facts.tz)),
      " Dates: ",
      cite("tzNewsAll"),
      ".",
    ],
    caption: [tzData(facts)],
  };
}
