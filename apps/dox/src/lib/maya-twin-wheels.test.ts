/** The Twin Wheels' facts against the real library, one test per kind of reading. */
import { WHEELS_PRESETS } from "~/data/maya-twin-wheels-presets";
import { daysBetween } from "./maya-calls";
import { loadMayaLib, type MayaLib } from "./maya-lib";
import {
  CUSTOM_PRESET_ID,
  MAX_CALL_LINES,
  dayFacts,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  wheelsFacts,
  type Ready,
} from "./maya-twin-wheels";

let lib: MayaLib;
beforeAll(async () => {
  lib = await loadMayaLib();
});

const TODAY = "2026-12-22";
const ready = (end: string, correlation: string): Ready => {
  const w = wheelsFacts(lib, { end, correlation });
  if (w.kind !== "ready") throw new Error(`${w.kind}: ${end}`);
  return w;
};

describe("wheelsFacts", () => {
  it("reads the window ending on 13.0.0.0.0 as one Calendar Round", () => {
    const w = ready("2012-12-21", "584283");
    expect(w.start).toBe("1961-01-03");
    expect(w.span).toBe(18980);
    expect(w.sizes).toEqual({ tzolkin: 260, haab: 365 });
    expect(w.calls.length).toBeLessThanOrEqual(MAX_CALL_LINES);
  });

  it("gives the same pair on both ends of the window", () => {
    for (const p of WHEELS_PRESETS.filter((x) => x.id !== "range-start")) {
      const s = presetState(p, TODAY);
      const w = ready(s.end, s.correlation);
      const first = dayFacts(lib, w, 0)!;
      const last = dayFacts(lib, w, w.span)!;
      expect(first.reading.tzolkin, p.id).toEqual(last.reading.tzolkin);
      expect(first.reading.haab, p.id).toEqual(last.reading.haab);
    }
  });

  it("idles at the start of the range, where no earlier round exists", () => {
    const w = wheelsFacts(lib, {
      end: "-271821-04-19",
      correlation: "584283",
    });
    expect(w).toMatchObject({ kind: "idle", why: "round" });
  });

  it("reads another pair under another correlation", () => {
    const a = dayFacts(lib, ready("2012-12-21", "584283"), 0)!;
    const b = dayFacts(lib, ready("2012-12-21", "584285"), 0)!;
    expect(a.reading.tzolkin).not.toEqual(b.reading.tzolkin);
  });

  it("states blank, not-a-number and refused correlations, and a refused end", () => {
    expect(wheelsFacts(lib, { end: "2012-12-21", correlation: "" })).toEqual({
      kind: "blank",
    });
    expect(wheelsFacts(lib, { end: "2012-12-21", correlation: "x" })).toEqual({
      kind: "not-a-number",
    });
    expect(
      wheelsFacts(lib, { end: "2012-12-21", correlation: "999999999999" }),
    ).toMatchObject({ kind: "correlation-refused" });
    expect(
      wheelsFacts(lib, { end: "2012-13-45", correlation: "584283" }),
    ).toMatchObject({ kind: "end-refused" });
    // A box left empty is no question yet, not a refused one.
    expect(wheelsFacts(lib, { end: "", correlation: "584283" })).toEqual({
      kind: "blank",
    });
  });
});

describe("dayFacts", () => {
  let w: Ready;
  beforeAll(() => {
    w = ready("2012-12-21", "584283");
  });

  it("starts both rings at place 0 and keeps every place under its ring's size", () => {
    expect(dayFacts(lib, w, 0)!.at).toEqual({ tzolkin: 0, haab: 0 });
    for (const day of [1, 37, 112, 260, 365, 5120, w.span - 1, w.span]) {
      const at = dayFacts(lib, w, day)!.at;
      expect(at.tzolkin, `day ${day}`).toBeLessThan(w.sizes.tzolkin);
      expect(at.haab, `day ${day}`).toBeLessThan(w.sizes.haab);
    }
  });

  it("brings the Tzolkʼin home after one Tzolkʼin round, but not the Haabʼ", () => {
    const at = dayFacts(lib, w, w.sizes.tzolkin)!.at;
    expect(at.tzolkin).toBe(0);
    expect(at.haab).not.toBe(0);
  });

  it("says where the pair last fell before a day", () => {
    expect(dayFacts(lib, w, w.span)!.previousRound).toBe(w.start);
    expect(dayFacts(lib, w, 1)!.reading.longCount).not.toBe("");
  });

  it("keeps every printed call list within the frame's lines", () => {
    for (const day of [0, 1, w.sizes.tzolkin, w.span]) {
      const n = w.calls.length + dayFacts(lib, w, day)!.calls.length;
      expect(n, `day ${day}`).toBeLessThanOrEqual(MAX_CALL_LINES);
    }
  });

  it("gives null for a day outside the library's reach", () => {
    expect(dayFacts(lib, w, 1.5)).toBeNull();
  });
});

describe("the window's length is the Finder's", () => {
  it("equals the days between two library Calendar Round lookups", () => {
    const w = ready("2012-12-21", "584283");
    const earlier = lib.maya.buildDateFromMayaCalendarRound(
      w.pair.tzolkin,
      w.pair.haab,
      lib.plain.subtractDate(w.end, { days: 1 }),
      584283,
    );
    expect(daysBetween(lib, earlier, w.end).days).toBe(w.span);
  });
});

describe("state", () => {
  it("opens on the first preset and reads a seed over it", () => {
    expect(readArgs({}, TODAY)).toEqual({
      end: TODAY,
      correlation: "584283",
      day: 0,
    });
    expect(readArgs({ preset: "other-correlation", day: 12 }, TODAY)).toEqual({
      end: "2012-12-21",
      correlation: "584285",
      day: 12,
    });
    expect(readArgs({ end: "abc", correlation: "q" }, TODAY)).toMatchObject({
      end: "abc",
      correlation: "q",
    });
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ preset: "today" })).toBe(true);
  });

  it("matches a preset, else custom, and writes the shortest permalink", () => {
    for (const p of WHEELS_PRESETS) {
      const s = presetState(p, TODAY);
      expect(matchPreset(s, TODAY)).toBe(p.id);
      expect(permalinkOf(s, TODAY)).toEqual({ preset: p.id });
    }
    const custom = { end: "2000-01-01", correlation: "584283", day: 4 };
    expect(matchPreset(custom, TODAY)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(custom, TODAY)).toEqual(custom);
  });
});
