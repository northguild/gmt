import { DEFAULT_FILTERS } from "~/data/pawukon-cycle-map-presets";
import {
  CHOOSE_TEXT,
  NEVER_TEXT,
  PARTIAL_TEXT,
  callText,
  countText,
  cycleReader,
  matchesOf,
  readArgs,
  stepMatch,
  type CycleMapState,
} from "./pawukon-cycle-map";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";

let lib: PawukonLib;
beforeAll(async () => {
  lib = await loadPawukonLib();
});

const stateOf = (args: Parameters<typeof readArgs>[0]): CycleMapState =>
  readArgs(args, "2026-04-13");

const matchDates = (args: Parameters<typeof readArgs>[0]): string[] => {
  const state = stateOf(args);
  return matchesOf(cycleReader(lib)(state.date).days, state).map((d) => d.date);
};

describe("the cycle that holds a date", () => {
  it("prints the day read as an object, not as quoted text", () => {
    const facts = cycleReader(lib)("2026-06-17");
    expect(callText(facts, stateOf({}))).toContain("; // { day: 74, ");
  });

  it("runs from day 1 to the day before the next cycle", () => {
    const facts = cycleReader(lib)("2026-06-17");
    expect(facts.first).toBe("2026-04-05");
    expect(facts.days[0]!.day.day).toBe(1);
    expect(facts.last).toBe("2026-10-31");
    expect(facts.next).toBe("2026-11-01");
    expect(facts.days.at(-1)!.date).toBe(facts.last);
    expect(cycleReader(lib)("2026-10-31").first).toBe("2026-04-05");
    expect(cycleReader(lib)("2026-11-01").first).toBe("2026-11-01");
  });

  it("marks the published Kajeng Kliwon days", () => {
    const found = matchDates({ preset: "kajeng-kliwon" });
    expect(found).toEqual(
      expect.arrayContaining([
        "2026-04-13",
        "2026-04-28",
        "2026-05-13",
        "2026-05-28",
        "2026-06-12",
        "2026-06-27",
      ]),
    );
    expect(found).toHaveLength(14);
  });

  it("marks the published Tumpek days", () => {
    const found = matchDates({ preset: "tumpek" });
    expect(found).toEqual(
      expect.arrayContaining([
        "2026-04-18",
        "2026-05-23",
        "2026-06-27",
        "2026-08-01",
        "2026-09-05",
        "2026-10-10",
      ]),
    );
    expect(found).toHaveLength(6);
  });

  it("counts one week day, two that never meet and none chosen", () => {
    const facts = cycleReader(lib)("2026-06-17");
    const count = (args: Parameters<typeof readArgs>[0]): string =>
      countText(facts, stateOf({ date: "2026-06-17", ...args }));
    expect(count({ first: "" })).toBe("42 days in this cycle");
    expect(count({ preset: "never-meet" })).toBe(NEVER_TEXT);
    expect(count({ first: "", second: "" })).toBe(CHOOSE_TEXT);
  });

  it("steps between matches and stops at both ends", () => {
    const state = stateOf({ date: "2026-04-13", ...DEFAULT_FILTERS });
    const facts = cycleReader(lib)(state.date);
    const matches = matchesOf(facts.days, state);
    expect(stepMatch(matches, facts.day!.day, 1)).toBe("2026-04-28");
    expect(stepMatch(matches, matches[0]!.day.day, -1)).toBe("");
    expect(stepMatch(matches, matches.at(-1)!.day.day, 1)).toBe("");
    expect(stepMatch(matches, matches.at(-1)!.day.day, -1)).toBe(
      matches.at(-2)!.date,
    );
  });

  it("reads no day twice while the date stays in the cycle", () => {
    const convert = vi.fn(lib.pawukon.convertDateToBalinesePawukon);
    const read = cycleReader({
      ...lib,
      pawukon: { ...lib.pawukon, convertDateToBalinesePawukon: convert },
    });
    read("2026-04-13");
    expect(convert.mock.calls.length).toBeGreaterThanOrEqual(210);
    convert.mockClear();
    for (const date of ["2026-04-14", "2026-10-31", "2026-04-05"]) read(date);
    expect(convert).not.toHaveBeenCalled();
    read("2026-11-01");
    expect(convert).toHaveBeenCalled();
  });

  it("reads nothing for text the library refuses", () => {
    const facts = cycleReader(lib)("2026-13-01");
    expect(facts).toMatchObject({ day: null, days: [], first: "", next: "" });
    expect(countText(facts, stateOf({}))).toBe("");
    expect(callText(facts, stateOf({}))).not.toContain("filter");
  });

  it("leaves out the days before the first supported date", () => {
    const facts = cycleReader(lib)("-271821-04-19");
    expect(facts.day).not.toBeNull();
    expect(facts.first).toBe("");
    expect(facts.days[0]!.date).toBe("-271821-04-19");
    expect(callText(facts, stateOf({}))).toContain("// no date");
  });

  it("leaves out the days after the last supported date", () => {
    const facts = cycleReader(lib)("+275760-09-13");
    expect(facts.day).not.toBeNull();
    expect(facts.next).toBe("");
    expect(facts.last).toBe("");
    expect(facts.days.at(-1)!.date).toBe("+275760-09-13");
    expect(callText(facts, stateOf({}))).toContain("// no date");
  });

  it("does not say two days never meet when part of the cycle has no date", () => {
    const facts = cycleReader(lib)("+275760-09-13");
    const state = stateOf({ first: "triwara:1", second: "sadwara:2" });
    expect(countText(facts, state)).toBe(PARTIAL_TEXT);
  });

  it("prints the filter it applied, with its count", () => {
    const state = stateOf({ preset: "kajeng-kliwon" });
    const text = callText(cycleReader(lib)(state.date), state);
    expect(text).toContain(
      "days.filter((d) => d.triwara === 3 && d.pancawara === 5) // 14 days",
    );
  });
});
