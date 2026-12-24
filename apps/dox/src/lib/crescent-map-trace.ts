/**
 * Traces the regions of a map whose two axes are thresholds: a higher threshold never gives an
 * earlier date, so every edge between two dates is a staircase that only falls. The map is found
 * by probing near its edges and nowhere else. No library and no DOM here.
 *
 * The axes are whole steps, `0..xMax` across and `0..yMax` up, so no float can drift. A probe
 * answers with an ISO date, or `""` where the pair has none; `""` counts as later than any date.
 */
import { edgeSteps } from "./call-probes";

/** A step pair to read: across, then up. */
export type Probe = readonly [x: number, y: number];

export interface Region {
  /** The ISO date of the region, `""` where its pairs have none. */
  start: string;
  /** For each step up, the last step across that is this date or earlier; -1 for none. */
  edges: readonly number[];
}

export interface Trace {
  /** The regions that hold at least one pair, earliest first. */
  regions: Region[];
  probes: number;
}

/** A region's share of the map, in steps; both ends of each span belong to it. */
export interface Cells {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** A guard on the walk of dates: the dates of one map lie within one month's start. */
const MAX_DATES = 31;

type Search<T> = Generator<Probe, T, string>;

/**
 * The trace, one probe at a time: it yields each pair it needs and takes the date back, so the
 * caller decides when to read and when to give the page a turn. Each pair is asked for once.
 * `next` gives the day after a date.
 */
export function* traceSteps(
  xMax: number,
  yMax: number,
  next: (date: string) => string,
): Search<Trace> {
  const read = new Map<string, string>();

  function* dateAt(x: number, y: number): Search<string> {
    const key = `${x},${y}`;
    let date = read.get(key);
    if (date === undefined) {
      date = yield [x, y];
      read.set(key, date);
    }
    return date;
  }

  /** The last step across at `y` that `within` accepts, known to lie in `[low, high]`. */
  function* edgeAt(
    y: number,
    low: number,
    high: number,
    within: (date: string) => boolean,
  ): Search<number> {
    if (low >= high) return low;
    if (within(yield* dateAt(high, y))) return high;
    if (!within(yield* dateAt(low + 1, y))) return low;
    const search = edgeSteps(low + 1, high);
    let step = search.next();
    while (!step.done) {
      step = search.next(!within(yield* dateAt(step.value, y)));
    }
    return step.value;
  }

  /** The edge of `within` at every step up: found at the ends, then by halving between them. */
  function* edgesOf(within: (date: string) => boolean): Search<number[]> {
    const edges: number[] = [];
    edges[0] = yield* edgeAt(0, -1, xMax, within);
    edges[yMax] = yield* edgeAt(yMax, -1, edges[0], within);
    function* fill(from: number, to: number): Search<void> {
      const low = edges[to]!;
      const high = edges[from]!;
      if (low === high) {
        for (let y = from + 1; y < to; y += 1) edges[y] = low;
      } else if (to - from > 1) {
        const mid = from + Math.trunc((to - from) / 2);
        edges[mid] = yield* edgeAt(mid, low, high, within);
        yield* fill(from, mid);
        yield* fill(mid, to);
      }
    }
    yield* fill(0, yMax);
    return edges;
  }

  const first = yield* dateAt(0, 0);
  const last = yield* dateAt(xMax, yMax);
  const everywhere = (x: number): number[] => Array<number>(yMax + 1).fill(x);
  const found: Region[] = [];
  if (first !== "") {
    /* Where the dates end: the far side of the map, or the edge of the pairs that have one. */
    const dated =
      last !== "" ? everywhere(xMax) : yield* edgesOf((date) => date !== "");
    let date = first;
    for (let i = 0; i < MAX_DATES && date !== last; i += 1) {
      const bound = date;
      const edges = yield* edgesOf((d) => d !== "" && d <= bound);
      found.push({ start: date, edges });
      if (edges.every((x, y) => x === dated[y])) break;
      date = next(date);
    }
    if (last !== "") found.push({ start: last, edges: everywhere(xMax) });
  }
  if (last === "") found.push({ start: "", edges: everywhere(xMax) });

  const regions = found.filter((region, i) =>
    region.edges.some((x, y) => x !== (i === 0 ? -1 : found[i - 1]!.edges[y])),
  );
  return { regions, probes: read.size };
}

/** The last step across of the region before `index` at `y`; -1 before the first. */
const before = (
  regions: readonly Region[],
  index: number,
  y: number,
): number => (index === 0 ? -1 : regions[index - 1]!.edges[y]!);

/** The region a pair lies in. */
export const regionAt = (
  regions: readonly Region[],
  x: number,
  y: number,
): number => regions.findIndex((region) => x <= region.edges[y]!);

/** A region as rectangles: each run of steps up that shares its two edges is one. */
export function cellsOf(regions: readonly Region[], index: number): Cells[] {
  const cells: Cells[] = [];
  const { edges } = regions[index]!;
  edges.forEach((x1, y) => {
    const x0 = before(regions, index, y) + 1;
    if (x0 > x1) return;
    const open = cells.at(-1);
    if (open && open.y1 === y - 1 && open.x0 === x0 && open.x1 === x1) {
      open.y1 = y;
    } else {
      cells.push({ x0, x1, y0: y, y1: y });
    }
  });
  return cells;
}

interface Neighbour {
  way: "right" | "up" | "left" | "down";
  /** The first step past the edge, on the axis the way moves along. */
  step: number;
  /** The region there. */
  index: number;
  /** Steps moved. */
  distance: number;
}

const WAYS = {
  right: [1, 0],
  up: [0, 1],
  left: [-1, 0],
  down: [0, -1],
} as const;

/** From a pair, the first pair of another region each way, nearest first. */
export function neighbours(
  regions: readonly Region[],
  x: number,
  y: number,
): Neighbour[] {
  const own = regionAt(regions, x, y);
  const xMax = regions.at(-1)!.edges[0]!;
  const yMax = regions.at(-1)!.edges.length - 1;
  const found: Neighbour[] = [];
  for (const way of Object.keys(WAYS) as Neighbour["way"][]) {
    const [dx, dy] = WAYS[way];
    for (let distance = 1; ; distance += 1) {
      const atX = x + dx * distance;
      const atY = y + dy * distance;
      if (atX < 0 || atX > xMax || atY < 0 || atY > yMax) break;
      const index = regionAt(regions, atX, atY);
      if (index !== own) {
        found.push({ way, step: dx === 0 ? atY : atX, index, distance });
        break;
      }
    }
  }
  return found.sort((a, b) => a.distance - b.distance);
}
