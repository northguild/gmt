/**
 * What Crescent Threshold Map reads: the start of one month at one place for the reader's two
 * values, and the map of that start over both. Every date is the library's. No DOM.
 *
 * The map is traced on steps of 0.1°, and its regions are given in degrees: a step's pair owns
 * the square round it, so a pair on the grid is always strictly inside its own region.
 */
import type { CrescentCriterion } from "@northguild/gmt/types";
import { refusedField, startOf } from "./crescent-calls";
import {
  cellsOf,
  neighbours,
  traceSteps,
  type Region,
} from "./crescent-map-trace";
import type { CrescentField, CrescentState } from "./crescent-fields";
import { withField } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import { criterionFrom, crescentYear, exampleOf } from "./crescent-state";
import type { CalendricalCall } from "./calendrical-adapter-types";

/** The map's two axes, in degrees, and the step both are read on. */
export const AXES = {
  elongation: { min: 0, max: 20, step: 0.1 },
  altitude: { min: 0, max: 15, step: 0.1 },
} as const;

const PER_DEGREE = 10;
const X_STEPS = AXES.elongation.max * PER_DEGREE;
const Y_STEPS = AXES.altitude.max * PER_DEGREE;

export interface ThresholdInput {
  /** The crescent year, as typed. */
  year: string;
  month: string;
  /** The place and the frames, with the pair as `altitude` and `elongation`. */
  criterion: CrescentState;
}

export interface MapProblem {
  field: CrescentField;
  code: "not-a-number" | "refused" | "no-date";
}

export interface PointFacts {
  /** The first day of the month; `""` where the pair gives none, `null` where nothing was read. */
  start: string | null;
  /** The pair in degrees; `null` where it was not read. */
  point: { elongation: number; altitude: number } | null;
  year: number | null;
  problem: MapProblem | null;
  calls: CalendricalCall[];
}

/** The one call at the reader's pair. */
export function pointFacts(
  lib: Pick<CrescentLib, "crescent">,
  input: ThresholdInput,
): PointFacts {
  const year = crescentYear(input.year);
  const read = criterionFrom(input.criterion);
  const unread = { start: null, point: null, year, calls: [] };
  if (read.kind !== "criterion") {
    return {
      ...unread,
      problem: { field: read.field, code: "not-a-number" },
    };
  }
  if (year === null) return { ...unread, problem: null };
  const { criterion } = read;
  const { start, call } = startOf(lib, criterion, year, input.month);
  return {
    start,
    point: {
      elongation: criterion.minimumElongation,
      altitude: criterion.minimumAltitude,
    },
    year,
    problem: null,
    calls: [call],
  };
}

/** The criterion the map is read with: the reader's, with the example's pair in place of theirs. */
function mapCriterion(input: ThresholdInput): CrescentCriterion | MapProblem {
  const rest = { ...input.criterion };
  delete rest.altitude;
  delete rest.elongation;
  const read = criterionFrom(rest);
  return read.kind === "criterion"
    ? read.criterion
    : { field: read.field, code: "not-a-number" };
}

/** What a map depends on; the same key reads the same map. */
export function mapKey(input: ThresholdInput): string {
  return JSON.stringify([
    crescentYear(input.year),
    input.month,
    mapCriterion(input),
  ]);
}

interface MapRect {
  elongation: readonly [number, number];
  altitude: readonly [number, number];
}

export interface MapRegion {
  /** The first day of the month there; `""` where those pairs give none. */
  start: string;
  rects: MapRect[];
  /** The corners of the region's outline, as `[elongation, altitude]`. */
  corners: (readonly [number, number])[];
}

export interface MapFacts {
  /** Earliest first; none where the map could not be read. */
  regions: MapRegion[];
  traced: Region[];
  probes: number;
  /** Why there is no map: the year, or a field the library does not take. */
  lost: { problem: MapProblem | null; calls: CalendricalCall[] } | null;
}

/** A step's square, in degrees, kept inside the axis. */
const span = (
  from: number,
  to: number,
  max: number,
): readonly [number, number] => [
  Math.max(0, (from * 2 - 1) / (PER_DEGREE * 2)),
  Math.min(max, (to * 2 + 1) / (PER_DEGREE * 2)),
];

/** A point of the union's outline is a corner of an odd number of its rectangles. */
function cornersOf(rects: readonly MapRect[]): MapRegion["corners"] {
  const seen = new Map<string, readonly [number, number]>();
  for (const rect of rects) {
    for (const x of rect.elongation) {
      for (const y of rect.altitude) {
        const key = `${x},${y}`;
        if (!seen.delete(key)) seen.set(key, [x, y]);
      }
    }
  }
  return [...seen.values()];
}

function regionOf(traced: readonly Region[], index: number): MapRegion {
  const rects = cellsOf(traced, index).map((cell): MapRect => ({
    elongation: span(cell.x0, cell.x1, AXES.elongation.max),
    altitude: span(cell.y0, cell.y1, AXES.altitude.max),
  }));
  return { start: traced[index]!.start, rects, corners: cornersOf(rects) };
}

const noMap = (
  problem: MapProblem | null,
  calls: CalendricalCall[] = [],
  probes = 0,
): MapFacts => ({
  regions: [],
  traced: [],
  probes,
  lost: { problem, calls },
});

/**
 * The map of the month's start. With a slicer the page gets a turn after each probe that used up
 * the slice; `null` once `signal` aborts, and nothing is read after that.
 */
export async function mapFacts(
  lib: Pick<CrescentLib, "crescent" | "plain">,
  input: ThresholdInput,
  signal?: AbortSignal,
  slicer?: { turn(): Promise<void> },
): Promise<MapFacts | null> {
  const year = crescentYear(input.year);
  const criterion = mapCriterion(input);
  if ("code" in criterion) return noMap(criterion);
  if (year === null) return noMap(null);

  const trace = traceSteps(
    X_STEPS,
    Y_STEPS,
    (date) => lib.plain.addDate(date, { days: 1 }) as string,
  );
  let step = trace.next();
  while (!step.done) {
    if (signal?.aborted) return null;
    const [x, y] = step.value;
    const tried = withField(
      withField(criterion, "elongation", x / PER_DEGREE),
      "altitude",
      y / PER_DEGREE,
    );
    step = trace.next(startOf(lib, tried, year, input.month).start);
    await slicer?.turn();
  }
  if (signal?.aborted) return null;
  const { regions: traced, probes } = step.value;

  /* No date anywhere: either the month has none, or the library does not take a field. */
  if (traced.length === 1 && traced[0]!.start === "") {
    const fault = refusedField(lib, criterion, exampleOf(input.criterion));
    if (fault?.reason === "refused") {
      return noMap(
        { field: fault.field, code: "refused" },
        fault.calls,
        probes,
      );
    }
  }
  return {
    regions: traced.map((_, i) => regionOf(traced, i)),
    traced,
    probes,
    lost: null,
  };
}

interface NextChange {
  axis: keyof typeof AXES;
  /** The first value past the edge. */
  degrees: number;
  /** Which way to set the value from the pair to get there. */
  move: "raised" | "lowered";
  start: string;
}

/** Whether a pair lies on the map's axes. */
export const onMap = (point: {
  elongation: number;
  altitude: number;
}): boolean =>
  (Object.keys(AXES) as (keyof typeof AXES)[]).every(
    (axis) => point[axis] >= AXES[axis].min && point[axis] <= AXES[axis].max,
  );

/**
 * From the pair, the nearest edge up, down, left and right and the date past each, nearest first.
 * `null` where the pair is off the map or there is no map.
 */
export function nextChange(
  map: MapFacts,
  point: { elongation: number; altitude: number },
): NextChange[] | null {
  if (map.lost !== null || !onMap(point)) return null;
  return neighbours(
    map.traced,
    Math.round(point.elongation * PER_DEGREE),
    Math.round(point.altitude * PER_DEGREE),
  ).map((found) => ({
    axis:
      found.way === "left" || found.way === "right" ? "elongation" : "altitude",
    degrees: found.step / PER_DEGREE,
    move: found.way === "right" || found.way === "up" ? "raised" : "lowered",
    start: map.traced[found.index]!.start,
  }));
}
