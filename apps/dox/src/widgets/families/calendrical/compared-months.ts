/**
 * comparedMonths: two calendars' months on one run of days, as lanes: a lane each, then a lane
 * hatching the days they read differently, with the key that names the fills. The caller gives
 * every month, stretch and name; the lanes know no calendar.
 */
import { chartKey } from "../../builders/chart-key";
import type { SafeHtml } from "../../builders/html";
import type { LaneMark, LaneSpec } from "./lanes-pager";
import { along, monthLane, type LaneRun } from "./month-lane";

/** The row of the lane of differences. */
export const DIFFERENCE_ROW = "difference";

/** A month of a lane: where it falls on the run of days, and the facts its mark names. */
export interface ComparedMonth {
  /** What the calendar calls this leap month, where that says more than "leap month". */
  readonly leapName?: string;
  from: number;
  to: number;
  code: string;
  /** Its first day, as written. */
  first: string;
  /** Its own length in days, or `null` where the library gave none. */
  length: number | null;
  leap: boolean;
  /** It starts its year, inside the run of days. */
  opensYear: boolean;
}

export interface ComparedSide {
  row: string;
  label: string;
  /** What the first day of its year is called. */
  yearStart: string;
  months: readonly ComparedMonth[];
}

/** A stretch of days the two read differently, and the days as words. */
interface ComparedStretch {
  from: number;
  to: number;
  words: string;
}

const days = (n: number): string => (n === 1 ? "1 day" : `${n} days`);

function sideLane(side: ComparedSide, i: 0 | 1, total: number): LaneSpec {
  const spec = monthLane<ComparedMonth & LaneRun>({
    row: side.row,
    label: side.label,
    runs: side.months.map((m) => ({ ...m, text: m.code })),
    days: total,
    at: null,
    markOf: (run, n) => ({
      label: `${side.label} ${run.code}${run.leap ? `, ${run.leapName ?? "leap month"}` : ""}, from ${run.first}${run.length === null ? "" : `, ${days(run.length)}`}`,
      series: i === 0 ? 1 : 2,
      pattern: run.leap ? "cross" : n % 2 === 0 ? "solid" : "outline",
    }),
  });
  const marks: LaneMark[] = side.months
    .filter((m) => m.opensYear)
    .slice(0, 1)
    .map((m) => ({
      label: `${side.yearStart}, ${m.first}`,
      at: along(m.from + 0.5, total),
      series: i === 0 ? 1 : 2,
      // The year starts where a month's code is written, so its mark takes the second row.
      under: true,
    }));
  return { ...spec, under: true, marks: [...spec.marks, ...marks] };
}

/** The two calendars' months and, below them, the days they disagree on. */
export function comparedMonthLanes(o: {
  sides: readonly [ComparedSide, ComparedSide];
  stretches: readonly ComparedStretch[];
  /** The days the run holds. */
  days: number;
}): LaneSpec[] {
  return [
    sideLane(o.sides[0], 0, o.days),
    sideLane(o.sides[1], 1, o.days),
    monthLane<ComparedStretch & LaneRun>({
      row: DIFFERENCE_ROW,
      label: "Differs",
      runs: o.stretches.map((s) => ({ ...s, text: "" })),
      days: o.days,
      at: null,
      markOf: (run) => ({
        label: `The calendars differ, ${run.words}`,
        series: 3,
        pattern: "hatch",
      }),
    }),
  ];
}

/** The key under the lanes: what a month's pattern and the hatch mean. */
export const comparedMonthsKey = (): SafeHtml =>
  chartKey([
    { series: 1, pattern: "solid", words: "A month" },
    { series: 1, pattern: "outline", words: "The next month" },
    { series: 1, pattern: "cross", words: "A leap month" },
    { series: 1, pattern: "solid", words: "Below the months: the year starts" },
    { series: 3, pattern: "hatch", words: "Days the calendars differ" },
  ]);
