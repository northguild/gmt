import { describe, expect, it } from "vitest";
import { callGmt, isSentinel } from "~/lib/slides/gmt-call";
import { VISUALS } from "./content";
import {
  ENGINES_CALLS,
  enginesRun,
  MOVED_CALLS,
  movedRun,
  THROW_CALLS,
  throwRun,
  WHY_NOT_ENGINE,
} from "./why-not";

describe("why-not-temporal code", () => {
  it("names the polyfill and its version, not a typed string", () => {
    expect(WHY_NOT_ENGINE).toMatch(/^temporal-polyfill \d+\.\d+\.\d+/);
    expect(throwRun().runtime).toBe(WHY_NOT_ENGINE);
  });

  it("shows only the error's name for a date that does not exist", () => {
    expect(throwRun().steps[0]!.out).toEqual(["RangeError"]);
  });

  it("moves 03:30 in Helsinki to 04:30+03:00", () => {
    expect(movedRun().steps[0]!.out).toEqual(["2027-03-28T04:30:00+03:00"]);
  });

  it("reuses the engines run's first step", () => {
    const run = enginesRun();
    expect(run.steps).toHaveLength(1);
    expect(run.steps[0]).toBe(VISUALS.runs.engines.steps[0]);
  });

  it("answers the engines point with GMT's call alone, beside the Temporal run", async () => {
    expect(ENGINES_CALLS.map((c) => c.bug)).toEqual([undefined]);
    const [call] = ENGINES_CALLS;
    expect(await callGmt(call!.module, call!.name, call!.args)).toBe("P1Y");
  });

  it("has GMT return its empty value for the bad date and refuse the missing time", async () => {
    for (const call of [...THROW_CALLS, ...MOVED_CALLS]) {
      expect(isSentinel(await callGmt(call.module, call.name, call.args))).toBe(
        true,
      );
    }
  });
});
