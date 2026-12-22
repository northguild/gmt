import { SPLIT_PRESETS } from "~/data/maya-correlation-split-presets";
import {
  CUSTOM_PRESET_ID,
  MAX_CALL_LINES,
  callsText,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  shiftSentence,
  splitCalls,
  splitFacts,
  valueRefused,
  widestShift,
  type SplitInput,
} from "./maya-correlation-split";
import { correlationEnds, dateEnds, daysBetween } from "./maya-calls";
import { loadMayaLib, type MayaLib } from "./maya-lib";

let lib: MayaLib;
beforeAll(async () => {
  lib = await loadMayaLib();
});

const lc = (value: string, a = "584283", b = "584285"): SplitInput => ({
  from: "long-count",
  value,
  a,
  b,
});
const date = (value: string, a = "584283", b = "584285"): SplitInput => ({
  from: "date",
  value,
  a,
  b,
});

describe("splitFacts from a Long Count", () => {
  it("reads 13.0.0.0.0 under two correlations and puts them the library's days apart", () => {
    const facts = splitFacts(lib, lc("13.0.0.0.0"));
    expect(facts.a).toMatchObject({ kind: "read", iso: "2012-12-21" });
    expect(facts.b).toMatchObject({ kind: "read", iso: "2012-12-23" });
    if (facts.a.kind !== "read" || facts.b.kind !== "read") throw new Error();
    // A round trip through the library: the Long Count read back is the one typed.
    expect(facts.a.reading.longCount).toBe("13.0.0.0.0");
    expect(facts.b.reading.longCount).toBe("13.0.0.0.0");
    expect(facts.shift).toMatchObject({
      kind: "days",
      days: daysBetween(lib, facts.a.iso, facts.b.iso).days,
    });
    expect(shiftSentence(facts.shift)).toBe("B is 2 days later than A");
  });

  it("says which column is earlier, and Same day for equal correlations", () => {
    const reversed = splitFacts(lib, lc("13.0.0.0.0", "584285", "584283"));
    expect(shiftSentence(reversed.shift)).toBe("B is 2 days earlier than A");
    const same = splitFacts(lib, lc("13.0.0.0.0", "584283", "584283"));
    expect(shiftSentence(same.shift)).toBe("Same day");
  });

  it("reads a refused Long Count once, as a refused value in both columns", () => {
    const facts = splitFacts(lib, lc("9.12.11.18.0.1"));
    expect(facts.a.kind).toBe("value-refused");
    expect(facts.b.kind).toBe("value-refused");
    expect(valueRefused(facts)).toBe(true);
    expect(facts.shift.kind).toBe("none");
  });

  it("separates a Long Count with no day under B from a refused one", () => {
    const ends = correlationEnds(lib);
    const far = dateEnds(lib).greatest;
    const text = lib.maya.convertDateToMayaLongCount(far, ends.least);
    const facts = splitFacts(
      lib,
      lc(text, String(ends.least), String(ends.greatest)),
    );
    expect(facts.a.kind).toBe("read");
    expect(facts.b.kind).toBe("out-of-range");
    expect(valueRefused(facts)).toBe(false);
    expect(facts.shift.kind).toBe("none");
  });
});

describe("splitFacts from a date", () => {
  it("measures the shift between the days that carry the date's Long Count", () => {
    const facts = splitFacts(lib, date("2012-12-21"));
    if (facts.a.kind !== "read" || facts.b.kind !== "read") throw new Error();
    expect(facts.a.reading.longCount).toBe("13.0.0.0.0");
    const other = lib.maya.buildDateFromMayaLongCount("13.0.0.0.0", 584285);
    expect(facts.shift).toMatchObject({
      kind: "days",
      days: daysBetween(lib, "2012-12-21", other).days,
    });
  });

  it("reads a refused date as a refused value", () => {
    const facts = splitFacts(lib, date("2012-13-45"));
    expect(facts.a.kind).toBe("value-refused");
    expect(valueRefused(facts)).toBe(true);
  });
});

describe("the correlations", () => {
  it("make no call for a blank or a non-numeric field", () => {
    const blank = splitFacts(lib, lc("13.0.0.0.0", "584283", ""));
    expect(blank.b).toEqual({ kind: "blank", of: "correlation" });
    expect(blank.shift.kind).toBe("none");
    expect(splitCalls(blank).every((c) => c.call.includes("584283"))).toBe(
      true,
    );
    const text = splitFacts(lib, lc("13.0.0.0.0", "584283", "abc"));
    expect(text.b).toEqual({ kind: "not-a-number" });
    expect(splitCalls(text).some((c) => c.call.includes("abc"))).toBe(false);
  });

  it("refuse a fraction after one build and a probe", () => {
    const facts = splitFacts(lib, lc("13.0.0.0.0", "584283", "584283.5"));
    expect(facts.b.kind).toBe("correlation-refused");
    const calls = facts.b.kind === "correlation-refused" ? facts.b.calls : [];
    expect(calls.map((c) => c.call.split("(")[0])).toEqual([
      "buildDateFromMayaLongCount",
      "convertDateToMayaLongCount",
    ]);
  });

  it("read a blank value as blank, not refused", () => {
    expect(splitFacts(lib, lc("")).a).toEqual({ kind: "blank", of: "value" });
  });
});

describe("the calls", () => {
  it("print one line each and never pass the frame's height", () => {
    for (const input of [
      lc("13.0.0.0.0"),
      date("2012-12-21"),
      lc("junk"),
      date("junk"),
      lc("13.0.0.0.0", "584283.5", "584285.5"),
    ]) {
      const text = callsText(splitFacts(lib, input));
      expect(text.split("\n").length).toBeLessThanOrEqual(MAX_CALL_LINES);
    }
  });

  it("print tzolkin results as written, not as a quoted string", () => {
    const text = callsText(splitFacts(lib, date("2012-12-21")));
    expect(text).toMatch(/convertDateToMayaTzolkin\(.*\); \/\/ \{/);
    expect(text).toContain('; // "13.0.0.0.0"');
  });
});

describe("widestShift", () => {
  it("is the span between the library's two correlation ends", () => {
    const ends = correlationEnds(lib);
    expect(widestShift(lib)).toBe(ends.greatest - ends.least);
  });
});

describe("state, arguments and permalink", () => {
  it("open on the first preset", () => {
    expect(readArgs({})).toEqual(presetState(SPLIT_PRESETS[0]!));
  });

  it("let a preset fill what is missing and a given key win, even when empty", () => {
    const state = readArgs({ preset: "zero-day", b: "" });
    expect(state).toMatchObject({ value: "0.0.0.0.0", a: "584283", b: "" });
    expect(matchPreset(state)).toBe(CUSTOM_PRESET_ID);
  });

  it("round-trip through the permalink", () => {
    for (const p of SPLIT_PRESETS) {
      expect(permalinkOf(presetState(p))).toEqual({ preset: p.id });
    }
    const custom = readArgs({
      from: "date",
      value: "2020-02-29",
      a: "1",
      b: "",
    });
    expect(permalinkOf(custom)).toEqual({
      from: "date",
      value: "2020-02-29",
      a: "1",
      b: "",
    });
  });
});

describe("the presets", () => {
  it("read the way the library reads them", () => {
    for (const p of SPLIT_PRESETS) {
      const facts = splitFacts(lib, presetState(p));
      expect(facts.a.kind).toBe("read");
      expect(facts.b.kind).toBe("read");
      expect(facts.shift.kind).toBe("days");
    }
    const first = SPLIT_PRESETS[0]!;
    const facts = splitFacts(lib, presetState(first));
    expect(facts.a).toMatchObject({ iso: "2012-12-21" });
  });
});
