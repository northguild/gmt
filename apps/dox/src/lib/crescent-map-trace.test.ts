/**
 * The trace on made-up step functions: the regions it finds are the function's own, and it asks
 * only near their edges, never twice for one pair.
 */
import { describe, expect, it } from "vitest";
import {
  cellsOf,
  neighbours,
  regionAt,
  traceSteps,
  type Trace,
} from "./crescent-map-trace";

const X = 200;
const Y = 150;

const next = (date: string): string =>
  `2026-01-${String(Number(date.slice(-2)) + 1).padStart(2, "0")}`;

type DateAt = (x: number, y: number) => string;

function trace(dateAt: DateAt): { found: Trace; asked: string[] } {
  const asked: string[] = [];
  const search = traceSteps(X, Y, next);
  let step = search.next();
  while (!step.done) {
    const [x, y] = step.value;
    asked.push(`${x},${y}`);
    step = search.next(dateAt(x, y));
  }
  return { found: step.value, asked };
}

/** Every pair of the map that the trace puts in another region than the function does. */
function wrong({ regions }: Trace, dateAt: DateAt): string[] {
  const out: string[] = [];
  for (let y = 0; y <= Y; y += 1) {
    for (let x = 0; x <= X; x += 1) {
      if (regions[regionAt(regions, x, y)]!.start !== dateAt(x, y)) {
        out.push(`${x},${y}`);
      }
    }
  }
  return out;
}

const oneRegion: DateAt = () => "2026-01-01";
const oneCorner: DateAt = (x, y) =>
  x <= 64 && y <= 52 ? "2026-01-01" : "2026-01-02";
/* Three nested corners, the last of them into pairs with no date. */
const threeCorners: DateAt = (x, y) =>
  x <= 64 && y <= 52
    ? "2026-01-01"
    : x <= 120 && y <= 90
      ? "2026-01-02"
      : x <= 170 && y <= 130
        ? "2026-01-03"
        : "";
/* An edge that runs straight up from the bottom border to the top one. */
const onBorder: DateAt = (x) => (x === 0 ? "2026-01-01" : "2026-01-02");

describe("traceSteps", () => {
  it.each([
    ["one region", oneRegion, ["2026-01-01"], 2],
    ["one corner", oneCorner, ["2026-01-01", "2026-01-02"], 0],
    [
      "three corners",
      threeCorners,
      ["2026-01-01", "2026-01-02", "2026-01-03", ""],
      0,
    ],
    ["an edge on the border", onBorder, ["2026-01-01", "2026-01-02"], 0],
  ])("finds %s", (_, dateAt, starts) => {
    const { found, asked } = trace(dateAt);
    expect(found.regions.map((region) => region.start)).toEqual(starts);
    expect(wrong(found, dateAt)).toEqual([]);
    expect(new Set(asked).size).toBe(asked.length);
    expect(found.probes).toBe(asked.length);
  });

  it("asks the two far corners only where the map has one date", () => {
    expect(trace(oneRegion).found.probes).toBe(2);
  });

  it("costs what its corners cost, out of 30,351 pairs", () => {
    expect({
      oneCorner: trace(oneCorner).found.probes,
      threeCorners: trace(threeCorners).found.probes,
      onBorder: trace(onBorder).found.probes,
    }).toMatchInlineSnapshot(`
      {
        "onBorder": 11,
        "oneCorner": 23,
        "threeCorners": 57,
      }
    `);
  });
});

describe("the regions of a trace", () => {
  const { regions } = trace(oneCorner).found;

  it("cuts a region into rectangles that share their edges", () => {
    expect(cellsOf(regions, 0)).toEqual([{ x0: 0, x1: 64, y0: 0, y1: 52 }]);
    expect(cellsOf(regions, 1)).toEqual([
      { x0: 65, x1: X, y0: 0, y1: 52 },
      { x0: 0, x1: X, y0: 53, y1: Y },
    ]);
  });

  it("finds the first pair of another region, nearest first", () => {
    expect(neighbours(regions, 60, 40)).toEqual([
      { way: "right", step: 65, index: 1, distance: 5 },
      { way: "up", step: 53, index: 1, distance: 13 },
    ]);
  });
});
