import {
  FINDER_FIELDS,
  finderFacts,
  type FinderInput,
  type FinderState,
} from "./calendar-round-finder";
import {
  FINDER_PRESETS,
  permalinkOf,
  presetState,
  readArgs,
  settle,
} from "./calendar-round-finder-state";
import { loadMayaLib, type MayaLib } from "./maya-lib";

let lib: MayaLib;
beforeAll(async () => {
  lib = await loadMayaLib();
});

const preset = (id: string): FinderState => {
  const p = FINDER_PRESETS.find((x) => x.id === id)!;
  return settle(lib, presetState(p));
};
const read = (input: FinderInput) => {
  const facts = finderFacts(lib, input);
  if (facts.kind !== "read") throw new Error(`not read: ${facts.kind}`);
  return facts;
};

describe("finderFacts for each preset", () => {
  it("finds a pair that occurs in every lane, once in the window", () => {
    const facts = read(preset("long-count-zero-pair"));
    expect(facts.tzolkin).toMatchObject({ kind: "match", iso: "2026-07-01" });
    expect(facts.round).toMatchObject({ kind: "match", iso: "1980-03-24" });
    expect(facts.window).toMatchObject({
      from: "1975-01-05",
      to: "2026-12-22",
      rangeStart: false,
      before: "1975-01-04",
    });
    // The Tzolkʼin and Haabʼ matches repeat at their own cycle, read as the days between them.
    expect(facts.gaps).toEqual({ tzolkin: 260, haab: 365 });
    expect(facts.tzolkin.lane).toHaveLength(73);
    expect(facts.haab.lane).toHaveLength(52);
    expect(facts.round.kind === "match" && facts.round.at).toBeLessThan(1);
  });

  it("walks each lane to the start of the window, one call per step", () => {
    const facts = read(preset("long-count-zero-pair"));
    const dates = new Set(facts.tzolkin.lane.map((m) => m.iso));
    expect(dates.size).toBe(facts.tzolkin.lane.length);
    expect(facts.sweepCalls.length).toBe(
      facts.tzolkin.lane.length + facts.haab.lane.length,
    );
    expect(facts.tzolkin.lane.at(-1)!.iso >= facts.window.from).toBe(true);
  });

  it("says a pair that never occurs, with both single lanes holding dates", () => {
    const facts = read(preset("never-pair"));
    expect(facts.tzolkin.kind).toBe("match");
    expect(facts.haab.kind).toBe("match");
    expect(facts.round.kind).toBe("never");
  });

  it("says before the range at the first date, and draws no earlier window", () => {
    const facts = read(preset("range-start"));
    expect(facts.window).toMatchObject({ rangeStart: true, before: null });
    expect(facts.tzolkin.kind).toBe("before-range");
    expect(facts.haab.kind).toBe("before-range");
    expect(facts.round.kind).toBe("before-range");
    expect(facts.tzolkin.lane).toEqual([]);
  });

  it("returns the reader's own day for the today preset", () => {
    const state = preset("today");
    const facts = read(state);
    expect(facts.tzolkin).toMatchObject({ iso: state.onOrBefore });
    expect(facts.round).toMatchObject({ iso: state.onOrBefore });
  });
});

describe("finderFacts for input the library cannot read", () => {
  const good = (): FinderInput => preset("long-count-zero-pair");

  it.each(FINDER_FIELDS)("names %s when it is blank, with no call", (field) => {
    const facts = finderFacts(lib, { ...good(), [field]: "" });
    expect(facts).toEqual({ kind: "blank", field });
  });

  it.each(FINDER_FIELDS.filter((f) => f !== "onOrBefore"))(
    "names %s when it is not a number",
    (field) => {
      expect(finderFacts(lib, { ...good(), [field]: "x" })).toEqual({
        kind: "not-a-number",
        field,
      });
    },
  );

  it("passes a date as typed and lets the library refuse it", () => {
    const facts = finderFacts(lib, { ...good(), onOrBefore: "x" });
    expect(facts.kind).toBe("date-refused");
    expect("calls" in facts && facts.calls.length).toBeGreaterThan(0);
  });

  it("refuses a correlation the library refuses", () => {
    const facts = finderFacts(lib, { ...good(), correlation: "1.5" });
    expect(facts.kind).toBe("correlation-refused");
  });

  it("names the Tzolkʼin number alone when only it is out of range", () => {
    const facts = read({ ...good(), tzNumber: "14" });
    expect(facts.tzolkin).toMatchObject({
      kind: "refused",
      fields: ["tzNumber"],
    });
    expect(facts.round).toMatchObject({
      kind: "refused",
      fields: ["tzNumber"],
    });
    expect(facts.haab.kind).toBe("match");
  });

  it("names the Haabʼ day when it is out of range for its month", () => {
    const facts = read({ ...good(), haabMonth: "19", haabDay: "5" });
    expect(facts.haab.kind).toBe("refused");
    expect(
      facts.haab.kind === "refused" && facts.haab.fields.length,
    ).toBeGreaterThan(0);
  });
});

describe("state, arguments and permalink", () => {
  it("opens on the first preset with no arguments", () => {
    expect(readArgs({}).preset).toBe(FINDER_PRESETS[0]!.id);
  });

  it("marks typed arguments as custom and sends every field in the permalink", () => {
    const state = readArgs({ tzNumber: "1" });
    expect(state.preset).toBe("custom");
    expect(Object.keys(permalinkOf(state))).toEqual([...FINDER_FIELDS]);
  });

  it("sends a preset by its id alone", () => {
    expect(permalinkOf(readArgs({ preset: "never-pair" }))).toEqual({
      preset: "never-pair",
    });
  });
});
