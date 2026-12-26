import { loadMadeUpLib } from "~/test/made-up-calendar";
import { madeUpCheck } from "~/test/made-up-date-check";
import type { DayLib } from "./day-lib";
import type { PrintedState } from "./printed-date-check";

const state = (over: Partial<PrintedState> = {}): PrintedState => ({
  year: "2001",
  monthCode: "M02",
  day: "3",
  date: "2001-02-03",
  ...over,
});

let lib: DayLib;
beforeAll(async () => {
  lib = await loadMadeUpLib();
});

describe("printedDateCheck", () => {
  it.each([
    ["a pair", {}, { kind: "pair", rules: ["only"] }],
    ["no pair", { date: "2001-02-04" }, { kind: "pair", rules: [] }],
    ["no day", { day: "31" }, { kind: "no-day" }],
    [
      "no ISO date",
      { date: "" },
      { kind: "no-date", isoDates: 1, rules: ["only"] },
    ],
    ["refused text", { year: "20x" }, { kind: "refused-text" }],
    ["a refused ISO date", { date: "2001-02-30" }, { kind: "refused-date" }],
  ])("answers %s", (_, over, answer) => {
    expect(madeUpCheck.facts(lib, state(over)).answer).toEqual(answer);
  });

  it("reads the typed ISO date, and draws the days round the built one", () => {
    const facts = madeUpCheck.facts(lib, state());
    expect(facts.readings[0]).toMatchObject({ monthCode: "M02", day: 3 });
    expect(facts.strip?.window.dates[7]).toBe("2001-02-03");
    expect(facts.strip?.lanes.only.at).toBe(7);
    expect(facts.strip?.paper).toEqual({ at: 7, note: "" });
  });

  it("keeps the last days when no variant has the day", () => {
    const last = madeUpCheck.facts(lib, state()).strip!.window;
    const facts = madeUpCheck.facts(lib, state({ day: "31" }), last);
    expect(facts.strip?.window).toBe(last);
  });

  it("matches a preset by its values, else the custom entry", () => {
    expect(madeUpCheck.matchPreset(state())).toBe("pair");
    expect(madeUpCheck.matchPreset(state({ day: "4" }))).toBe("custom");
    expect(madeUpCheck.readArgs({ day: 4 }).date).toBe("");
  });
});
