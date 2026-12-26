/**
 * Where a date stands on a chart of years against the places of a year: years run left to right,
 * the start of a year is at the top, and a line that passes it is cut there, never drawn across.
 * It knows years and places; no calendar, festival or date library. Pure.
 */
import { keepApart } from "~/lib/keep-apart";

/** One date: its year, and its place in that year from 0 (the start) towards 1. */
export interface DatePoint {
  year: number;
  at: number;
}

/** A stretch of points joined into one line; a run of one is a dot. */
export interface DateRun {
  points: readonly DatePoint[];
  /** The line passed the edge of the year to get here. */
  cutStart: boolean;
  /** The line passes the edge of the year after its last point. */
  cutEnd: boolean;
  /** Drawn thin, as less certain. */
  faint?: boolean;
}

/** The least gap between two end labels, in percent of the field. */
const LABEL_GAP = 9;

const round = (n: number): number => Math.round(n * 1000) / 1000;

/**
 * The runs of one line's dates. A new run starts where the year does not follow the last one, or
 * where the place moves by more than half a year. The second kind is a cut at the year's edge; a
 * gap of years is not.
 */
export function cutRuns(dates: readonly DatePoint[]): DateRun[] {
  const sorted = [...dates].sort((a, b) => a.year - b.year || a.at - b.at);
  const runs: {
    points: DatePoint[];
    cutStart: boolean;
    cutEnd: boolean;
  }[] = [];
  for (const point of sorted) {
    const run = runs.at(-1);
    const last = run?.points.at(-1);
    const near = last !== undefined && point.year - last.year <= 1;
    const passed = near && Math.abs(point.at - last.at) > 0.5;
    if (run !== undefined && !passed && near && point.year > last.year) {
      run.points.push(point);
      continue;
    }
    if (run !== undefined && passed) run.cutEnd = true;
    runs.push({ points: [point], cutStart: passed, cutEnd: false });
  }
  return runs;
}

export interface DateYears {
  from: number;
  to: number;
}

/** A year's place along the axis, in percent. */
export const alongOf = (years: DateYears, year: number): number =>
  round(((year - years.from) / (years.to - years.from)) * 100);

/** A date's place down the axis, in percent from the top. */
const downOf = (at: number): number => round(at * 100);

interface PathGeometry {
  d: string;
  faint: boolean;
}

interface MarkGeometry {
  x: number;
  y: number;
}

interface ArrowGeometry extends MarkGeometry {
  /** At the top edge, pointing up; else at the bottom edge, pointing down. */
  up: boolean;
}

interface LineRuns {
  paths: PathGeometry[];
  /** The runs of one. */
  dots: MarkGeometry[];
  arrows: ArrowGeometry[];
}

export function runsGeometry(
  years: DateYears,
  runs: readonly DateRun[],
): LineRuns {
  const out: LineRuns = { paths: [], dots: [], arrows: [] };
  const mark = (p: DatePoint): MarkGeometry => ({
    x: alongOf(years, p.year),
    y: downOf(p.at),
  });
  for (const run of runs) {
    const marks = run.points.map(mark);
    const first = marks[0];
    const last = marks.at(-1);
    if (first === undefined || last === undefined) continue;
    if (marks.length === 1) {
      out.dots.push(first);
    } else {
      out.paths.push({
        d: marks.map((m, i) => `${i === 0 ? "M" : "L"}${m.x} ${m.y}`).join(""),
        faint: run.faint === true,
      });
    }
    if (run.cutStart) out.arrows.push({ ...first, up: first.y < 50 });
    if (run.cutEnd) out.arrows.push({ ...last, up: last.y < 50 });
  }
  return out;
}

/**
 * Where each line's end label stands, in percent from the bottom, moved apart where two would
 * meet; `null` for a line with no date.
 */
export function endLevels(
  lines: readonly (readonly DateRun[])[],
): (number | null)[] {
  const ends = lines.map((runs) => {
    const last = runs.at(-1)?.points.at(-1);
    return last === undefined ? null : 100 - downOf(last.at);
  });
  const apart = keepApart(
    ends.filter((level) => level !== null),
    LABEL_GAP,
  );
  let next = 0;
  return ends.map((level) => (level === null ? null : apart[next++]!));
}

/** The places down the axis of the dates one line has in `year`: none, one or two. */
export function placesIn(runs: readonly DateRun[], year: number): number[] {
  return runs
    .flatMap((run) => run.points)
    .filter((p) => p.year === year)
    .map((p) => downOf(p.at));
}
