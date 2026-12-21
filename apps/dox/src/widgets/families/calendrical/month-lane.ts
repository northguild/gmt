/**
 * monthLane: one calendar's months of a window of days as a lane of `lanesPager`. Each run of
 * days is a mark, the text a run carries is written along it, and the day the reader chose is an
 * emphasised mark. The caller gives the runs in whole-day offsets and the window's length; the lane
 * knows no calendar.
 *
 * A mark takes its series, pattern and label from `markOf`; the default alternates series and
 * pattern run by run and names the days it covers.
 */
import type { MarkOptions } from "../../builders/timeline";
import type { LaneMark, LaneSpec } from "./lanes-pager";

/** The day of the window as a position along the axis, from 0 to 1. */
export const along = (index: number, days: number): number => index / days;

const DAYS = (from: number, to: number): string =>
  `day ${from + 1} to ${to + 1} of the year`;

/** A run of days: the first and last offset, the text written on it, and whether the library had no date. */
export interface LaneRun {
  from: number;
  to: number;
  text: string;
  empty?: boolean;
}

type RunMark = Pick<MarkOptions, "label" | "series" | "pattern">;

const defaultMarkOf = (run: LaneRun, index: number): RunMark => ({
  label:
    run.text === ""
      ? DAYS(run.from, run.to)
      : `${run.text}, ${DAYS(run.from, run.to)}`,
  series: ((index % 4) + 1) as 1 | 2 | 3 | 4,
  pattern: index % 2 === 0 ? "solid" : "hatch",
});

interface MonthLaneOptions<R extends LaneRun> {
  row: string;
  label: string;
  runs: readonly R[];
  /** The days the window holds. */
  days: number;
  /** The offset of the chosen day, or `null` for none. */
  at: number | null;
  markOf?: (run: R, index: number) => RunMark;
}

export function monthLane<R extends LaneRun>(o: MonthLaneOptions<R>): LaneSpec {
  const markOf = o.markOf ?? defaultMarkOf;
  const marks: LaneMark[] = o.runs.map((run, i) => ({
    ...markOf(run, i),
    at: along(run.from, o.days),
    span: along(run.to - run.from + 1, o.days),
    empty: run.empty,
  }));
  if (o.at !== null) {
    marks.push({
      label: `The date, ${DAYS(o.at, o.at)}`,
      at: along(o.at + 0.5, o.days),
      emphasis: true,
    });
  }
  return {
    row: o.row,
    label: o.label,
    marks,
    values: o.runs.flatMap((run) =>
      run.empty === true || run.text === ""
        ? []
        : [{ text: run.text, at: along((run.from + run.to + 1) / 2, o.days) }],
    ),
  };
}
