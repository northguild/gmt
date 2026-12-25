/**
 * @vitest-environment jsdom
 *
 * The map against the library: each preset's traced regions give the same date as a direct call
 * at every whole degree, and the trace costs a fraction of that grid.
 *
 * Measured probes a trace, and its time under Node on one laptop, where one probe is 30 to 90 ms:
 *
 * - `kuala-lumpur-1447-m09` 24 probes, 1.8 s
 * - `kuala-lumpur-1443-m10` 32 probes, 1.7 s
 * - `southern-place` 62 probes, 5.3 s
 * - `northern-place` 56 probes, 1.8 s
 * - Kuala Lumpur, M01 to M12 of 1447: 22 to 43 probes, 1.5 to 2.5 s
 */
import * as calendrical from "@northguild/gmt/calendrical";
import * as plain from "@northguild/gmt/plain";
import { describe, expect, it } from "vitest";
import { THRESHOLD_PRESETS } from "~/data/crescent-threshold-map-presets";
import { startOf } from "./crescent-calls";
import { withField } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import { crescentYear, criterionFrom } from "./crescent-state";
import { presetState } from "./crescent-threshold-map-state";
import {
  AXES,
  mapFacts,
  nextChange,
  pointFacts,
  type MapFacts,
} from "./crescent-threshold-map";
import { sentenceOf } from "./crescent-threshold-map-view";

const lib = {
  crescent: calendrical,
  plain,
} as unknown as CrescentLib;

/** No preset's trace asks the library more often than this. */
const PROBE_CEILING = 80;

const dateIn = (map: MapFacts, x: number, y: number) =>
  map.regions.find((region) =>
    region.rects.some(
      (rect) =>
        x >= rect.elongation[0] &&
        x <= rect.elongation[1] &&
        y >= rect.altitude[0] &&
        y <= rect.altitude[1],
    ),
  )?.start;

describe.each(THRESHOLD_PRESETS)("the map of $id", (preset) => {
  const state = presetState(preset);

  it("agrees with the library at every whole degree", async () => {
    const map = (await mapFacts(lib, state))!;
    expect(map.lost).toBeNull();
    expect(map.probes).toBeLessThanOrEqual(PROBE_CEILING);
    const read = criterionFrom(state.criterion);
    if (read.kind !== "criterion") throw new Error(read.problem.field);
    const off: string[] = [];
    for (let y = 0; y <= AXES.altitude.max; y += 1) {
      for (let x = 0; x <= AXES.elongation.max; x += 1) {
        const tried = withField(
          withField(read.criterion, "elongation", x),
          "altitude",
          y,
        );
        const { start } = startOf(
          lib,
          tried,
          crescentYear(state.year)!,
          state.month,
        );
        if (dateIn(map, x, y) !== start) off.push(`${x},${y} ${start}`);
      }
    }
    expect(off).toEqual([]);
  }, 600_000);
});

describe("the point and the map", () => {
  const state = presetState(THRESHOLD_PRESETS[0]!);

  it("reads one call for the pair, and the region under it has its date", async () => {
    const facts = pointFacts(lib, state);
    expect(facts).toMatchObject({
      start: "2026-02-19",
      point: { elongation: 6.4, altitude: 3 },
      problem: null,
    });
    expect(facts.calls).toHaveLength(1);
    const map = (await mapFacts(lib, state))!;
    expect(dateIn(map, 6.4, 3)).toBe(facts.start);
    const [nearest] = nextChange(map, facts.point!)!;
    const past = pointFacts(lib, {
      ...state,
      criterion: {
        ...state.criterion,
        [nearest!.axis]: String(nearest!.degrees),
      },
    });
    expect(past.start).toBe(nearest!.start);
  }, 60_000);

  it("says which way to set a value to reach the next date", async () => {
    const far = {
      ...state,
      criterion: { ...state.criterion, elongation: "20" },
    };
    const map = (await mapFacts(lib, far))!;
    expect(sentenceOf(far.month, pointFacts(lib, far), map)).toContain(
      "with elongation lowered to 11.1°.",
    );
  }, 60_000);

  it("has no next change off the map", async () => {
    const map = (await mapFacts(lib, state))!;
    expect(nextChange(map, { elongation: 25, altitude: 3 })).toBeNull();
  }, 60_000);

  it("names a zone the library does not take, and draws no region", async () => {
    const map = (await mapFacts(lib, {
      ...state,
      criterion: { ...state.criterion, zone: "Mars/Olympus" },
    }))!;
    expect(map.regions).toEqual([]);
    expect(map.lost?.problem).toEqual({ field: "zone", code: "refused" });
  }, 60_000);

  it("reads nothing once aborted", async () => {
    const stopped = new AbortController();
    stopped.abort();
    expect(await mapFacts(lib, state, stopped.signal)).toBeNull();
  });
});
