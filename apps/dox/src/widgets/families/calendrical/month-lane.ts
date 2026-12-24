/**
 * monthLane: one calendar's months of a window of days as a lane of `lanesPager`. Each run of
 * days is a mark, the text a run carries is written along it, and the day the reader chose is an
 * emphasised mark. The caller gives the runs in whole-day offsets and the window's length; the lane
 * knows no calendar.
 *
 * A mark takes its series, pattern and label from `markOf`; the default alternates series and
 * pattern run by run and names the days it covers, as days of a year or by `dayName`.
 *
 * Where labels collide, the label of a short run stays: an interior run that is not empty and is
 * shorter than half the longest interior run. The first and last runs are cut by the window, so
 * their length says nothing about the month. A short block of extra days keeps its label this
 * way, and no month code or calendar is named.
 *
 * With `under` the lane has a second row and the chosen day's mark sits in it, clear of the text
 * written along the runs.
 */
import type { MarkOptions } from "../../builders/timeline";
import type { LaneMark, LaneSpec } from "./lanes-pager";

/** The day of the window as a position along the axis, from 0 to 1. */
export const along = (index: number, days: number): number => index / days;

/** The default names of a run's days and of the chosen day: days of a year. */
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

const defaultMarkOf = (run: LaneRun, index: number, name: string): RunMark => ({
  label: name,
  series: ((index % 4) + 1) as 1 | 2 | 3 | 4,
  pattern: index % 2 === 0 ? "solid" : "hatch",
});

/** Neighbouring runs told apart by two marks in turn, for a lane whose colours carry no meaning. */
export const alternateMarkOf = (
  _run: LaneRun,
  index: number,
  name: string,
): RunMark => ({
  label: name,
  series: index % 2 === 0 ? 1 : 3,
  pattern: index % 2 === 0 ? "solid" : "hatch",
});

const runLength = (run: LaneRun): number => run.to - run.from + 1;

/** The runs whose label stays where labels collide. */
function keptRuns<R extends LaneRun>(runs: readonly R[]): ReadonlySet<R> {
  const interior = runs.slice(1, -1).filter((run) => run.empty !== true);
  const longest = Math.max(0, ...interior.map(runLength));
  return new Set(interior.filter((run) => runLength(run) * 2 < longest));
}

interface MonthLaneOptions<R extends LaneRun> {
  row: string;
  label: string;
  runs: readonly R[];
  /** The days the window holds. */
  days: number;
  /** The offset of the chosen day, or `null` for none. */
  at: number | null;
  /** The name of the chosen day's mark; without it the mark names its day of the year. */
  atLabel?: string;
  /** `name` is the label the default would give: the run's text, then its days. */
  markOf?: (run: R, index: number, name: string) => RunMark;
  /** What one day of the window is called, where "day N of the year" is wrong. */
  dayName?: (offset: number) => string;
  /** Draws the chosen day's mark in a second row, so it covers no run's text. */
  under?: boolean;
}

export function monthLane<R extends LaneRun>(o: MonthLaneOptions<R>): LaneSpec {
  const markOf = o.markOf ?? defaultMarkOf;
  const { dayName } = o;
  const days = (from: number, to: number): string =>
    dayName === undefined
      ? DAYS(from, to)
      : from === to
        ? dayName(from)
        : `${dayName(from)} to ${dayName(to)}`;
  const nameOf = (run: LaneRun): string =>
    run.text === ""
      ? days(run.from, run.to)
      : `${run.text}, ${days(run.from, run.to)}`;
  const kept = keptRuns(o.runs);
  const marks: LaneMark[] = o.runs.map((run, i) => ({
    ...markOf(run, i, nameOf(run)),
    at: along(run.from, o.days),
    span: along(run.to - run.from + 1, o.days),
    empty: run.empty,
  }));
  if (o.at !== null) {
    marks.push({
      label: o.atLabel ?? `The date, ${days(o.at, o.at)}`,
      at: along(o.at + 0.5, o.days),
      emphasis: true,
      ...(o.under ? { under: true } : {}),
    });
  }
  return {
    row: o.row,
    label: o.label,
    ...(o.under ? { under: true } : {}),
    marks,
    values: o.runs.flatMap((run) =>
      run.empty === true || run.text === ""
        ? []
        : [
            {
              text: run.text,
              at: along((run.from + run.to + 1) / 2, o.days),
              ...(kept.has(run) ? { keep: true as const } : {}),
            },
          ],
    ),
  };
}
