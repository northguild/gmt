import {
  DRUM_GHOSTS,
  ODOMETER_PRESETS,
  PLACE_UNITS,
} from "~/data/long-count-odometer-presets";
import {
  CUSTOM_PRESET_ID,
  isSeeded,
  matchPreset,
  odometerFacts,
  permalinkOf,
  presetState,
  readArgs,
  seedState,
  stepFacts,
  type OdometerState,
} from "./long-count-odometer";
import { mayaGhosts } from "../widgets/families/maya/maya-plates";
import { loadMayaLib, type MayaLib } from "./maya-lib";

let lib: MayaLib;
beforeAll(async () => {
  lib = await loadMayaLib();
});

const at = (longCount: string, correlation = "584283"): OdometerState => ({
  longCount,
  correlation,
});

describe("presets and arguments", () => {
  it("has a preset for each tool-page link, and the first is the default", () => {
    expect(ODOMETER_PRESETS.map((p) => p.id)).toEqual([
      "thirteen-baktun",
      "zero",
      "range-end",
      "today",
    ]);
    expect(readArgs(lib, {})).toEqual(at("13.0.0.0.0"));
  });

  it("round-trips each preset through the permalink", () => {
    for (const p of ODOMETER_PRESETS) {
      const state = presetState(lib, p);
      expect(matchPreset(lib, state)).toBe(p.id);
      expect(permalinkOf(lib, state)).toEqual({ preset: p.id });
    }
  });

  it("keeps typed text over a preset, and a cleared field is a state", () => {
    expect(readArgs(lib, { preset: "zero", longCount: "" })).toEqual(
      at("", "584283"),
    );
    const typed = at("1.2.3.4.5", "600000");
    expect(matchPreset(lib, typed)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(lib, typed)).toEqual({
      longCount: "1.2.3.4.5",
      correlation: "600000",
    });
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ preset: "zero" })).toBe(true);
  });

  it("reads today's count from the library for the today preset", () => {
    const today = ODOMETER_PRESETS.find((p) => p.id === "today")!;
    const state = presetState(lib, today);
    expect(odometerFacts(lib, state).kind).toBe("read");
  });

  it("seeds the server markup with no library", () => {
    expect(seedState({ preset: "zero" })).toEqual({
      state: at("0.0.0.0.0"),
      preset: "zero",
    });
    expect(seedState({ preset: "today" }).state.longCount).toBe("");
    expect(seedState({ longCount: "1.0.0.0.0" }).preset).toBe(CUSTOM_PRESET_ID);
  });

  it("holds the lower drums at the width the library's widest count needs", () => {
    // The baktun's room is read from the library once it loads; the rest is this constant.
    const widest = mayaGhosts(lib).longCount.split(".");
    expect(DRUM_GHOSTS.slice(1).map((g) => g.length)).toEqual(
      widest.slice(1).map((g) => g.length),
    );
  });
});

describe("odometerFacts", () => {
  it("reads 13.0.0.0.0 as 21 December 2012 with the library's counts", () => {
    const facts = odometerFacts(lib, at("13.0.0.0.0"));
    expect(facts).toMatchObject({
      kind: "read",
      iso: "2012-12-21",
      places: ["13", "0", "0", "0", "0"],
    });
  });

  it("measures one of each place in days with the library", () => {
    const facts = odometerFacts(lib, at("0.0.0.0.0"));
    if (facts.kind !== "read") throw new Error("not read");
    expect(facts.placeValues.map((v) => v.days)).toEqual([
      144000, 7200, 360, 20, 1,
    ]);
    // Each call is the library's own: nothing is typed in by the tool.
    const calls = facts.placeValues[0]!.calls;
    expect(calls.map((c) => c.call)).toEqual([
      'buildDateFromMayaLongCount("0.0.0.0.0", 584283)',
      'buildDateFromMayaLongCount("1.0.0.0.0", 584283)',
      expect.stringMatching(/^diffDate\(/),
    ]);
  });

  it("names why a count does not read, in the order the fields are judged", () => {
    expect(odometerFacts(lib, at("13.0.0.0.0", ""))).toMatchObject({
      kind: "blank",
      field: "correlation",
    });
    expect(odometerFacts(lib, at("13.0.0.0.0", "abc"))).toMatchObject({
      kind: "not-a-number",
    });
    expect(odometerFacts(lib, at(""))).toMatchObject({
      kind: "blank",
      field: "longCount",
    });
    expect(odometerFacts(lib, at("9.12.11.18.0"))).toMatchObject({
      kind: "long-count-refused",
    });
    expect(odometerFacts(lib, at("708.0.0.0.0"))).toMatchObject({
      kind: "out-of-range",
    });
  });
});

describe("stepFacts", () => {
  it("steps one of each place up from 0.0.0.0.0 to that place's own unit", () => {
    PLACE_UNITS.forEach(({ unit }, i) => {
      const step = stepFacts(lib, at("0.0.0.0.0"), i, 1);
      if (step.kind !== "stepped") throw new Error(`${unit}: ${step.kind}`);
      expect(step.to.longCount).toBe(unit);
      expect(step.changed).toEqual([i]);
    });
  });

  it("carries: one kin up from 0.0.0.0.19 reaches the winal", () => {
    const step = stepFacts(lib, at("0.0.0.0.19"), 4, 1);
    if (step.kind !== "stepped") throw new Error(step.kind);
    expect(step.to.longCount).toBe("0.0.0.1.0");
    expect(step.changed).toEqual([3, 4]);
  });

  it("steps down past the start into a negative baktun", () => {
    const step = stepFacts(lib, at("0.0.0.0.0"), 4, -1);
    if (step.kind !== "stepped") throw new Error(step.kind);
    expect(step.to.longCount).toBe("-1.19.19.17.19");
  });

  it("has no day one kin past the end of the range", () => {
    const step = stepFacts(lib, at("707.6.14.3.5"), 4, 1);
    expect(step).toMatchObject({ kind: "past-range", place: 4, sign: 1 });
    expect(step.kind === "past-range" && step.calls.length).toBeGreaterThan(0);
  });

  it("has nothing to step when the fields do not read", () => {
    expect(stepFacts(lib, at("9.12.11.18.0"), 0, 1).kind).toBe("unread");
  });

  it("agrees with the library's own date arithmetic for every preset and place", () => {
    for (const p of ODOMETER_PRESETS) {
      const state = presetState(lib, p);
      const read = odometerFacts(lib, state);
      if (read.kind !== "read") throw new Error(p.id);
      PLACE_UNITS.forEach((_, i) => {
        const days = read.placeValues[i]!.days!;
        const up = stepFacts(lib, state, i, 1);
        const expected = lib.plain.addDate(read.iso, { days });
        if (expected === "") expect(up.kind).toBe("past-range");
        else {
          if (up.kind !== "stepped") throw new Error(`${p.id} ${i}`);
          expect(up.to.iso).toBe(expected);
        }
      });
    }
  });
});
