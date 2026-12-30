import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import {
  isSeeded,
  lineOf,
  matchPreset,
  permalinkOf,
  printedFacts,
  readArgs,
  type PrintedState,
} from "./printed-bangla-date-check";
import { PRINTED_PRESETS } from "~/data/printed-bangla-date-check-presets";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

const state = (
  year: string,
  monthCode: string,
  day: string,
  date = "",
): PrintedState => ({ year, monthCode, day, date });

const line = (s: PrintedState) => lineOf(printedFacts(lib, s));

describe("the Printed Bangla Date Check's facts", () => {
  it.each([
    ["1430", "M11", "30", ["2024-03-14", "2024-03-13", "2024-03-14"]],
    ["1396", "M12", "31", ["1990-04-14", "", ""]],
    ["1402", "M11", "31", ["", "1996-03-14", ""]],
    ["1429", "M06", "31", ["", "", "2022-10-16"]],
    ["1433", "M09", "1", ["2026-12-16", "2026-12-15", "2026-12-16"]],
    ["1433", "M09", "8", ["2026-12-23", "2026-12-22", "2026-12-23"]],
    ["1433", "M12", "31", ["", "", ""]],
  ])("builds %s %s %s under each rule", (year, monthCode, day, isos) => {
    expect(printedFacts(lib, state(year, monthCode, day)).isos).toEqual(isos);
  });

  it.each([
    ["two-rules", "The 1988 and 2019 rules give this pair."],
    ["only-1988", "Only the 1988 rule gives this pair."],
    ["only-1994", "Only the 1994 rule gives this pair."],
    ["only-2019", "Only the 2019 rule gives this pair."],
    ["no-iso", "The rules give two ISO dates."],
    [
      "no-rule",
      "No rule gives this pair. The paper may follow another calendar, such as West Bengal's. When Each Solar Month Begins shows its month starts.",
    ],
  ])("says what preset %s gives", (preset, sentence) => {
    expect(line(readArgs({ preset }))).toBe(sentence);
  });

  it("says the other answers", () => {
    expect(line(state("1430", "M12", "1", "2024-03-15"))).toBe(
      "All three rules give this pair.",
    );
    expect(line(state("1429", "M06", "31"))).toBe(
      "Only the 2019 rule has this day.",
    );
    expect(line(state("1433", "M12", "31"))).toBe(
      "No rule has this day in 1433.",
    );
    expect(line(state("1433", "M09", "32"))).toBe(
      "No rule has this day in 1433.",
    );
    expect(line(state("1433", "M09", "0"))).toBe(
      "No rule has this day in 1433.",
    );
    expect(line(state("14x3", "M09", "1"))).toBe(
      "⟨ NO SIGNAL — invalid input ⟩",
    );
  });

  it("refuses an ISO date the library does not read, and still builds", () => {
    const facts = printedFacts(lib, state("1430", "M11", "30", "2024-02-30"));
    expect(facts.refusedDate).toBe(true);
    expect(facts.answer.kind).toBe("refused-date");
    expect(lineOf(facts)).toBe("");
    expect(facts.isos[0]).toBe("2024-03-14");
    expect(facts.strip?.paper).toEqual({ at: null, note: "no ISO date" });
  });

  it("draws sixteen days from a week before the earliest ISO date", () => {
    const { strip } = printedFacts(
      lib,
      state("1430", "M11", "30", "2024-03-14"),
    );
    const { dates } = strip!.window;
    expect(dates).toHaveLength(16);
    expect(dates[0]).toBe("2024-03-06");
    expect(
      (["1988", "1994", "2019"] as const).map(
        (rule) => dates[strip!.lanes[rule].at!],
      ),
    ).toEqual(["2024-03-14", "2024-03-13", "2024-03-14"]);
    expect(dates[strip!.paper.at!]).toBe("2024-03-14");
    expect(strip!.paper.note).toBe("");
  });

  it("says when the ISO date lies outside the strip", () => {
    const { strip } = printedFacts(
      lib,
      state("1430", "M11", "30", "2024-06-01"),
    );
    expect(strip!.paper).toEqual({ at: null, note: "outside these days" });
  });

  it("keeps the last days, with no rule's mark, when no rule has the day", () => {
    const first = printedFacts(lib, state("1430", "M11", "30"));
    const next = printedFacts(
      lib,
      state("1433", "M12", "31"),
      first.strip!.window,
    );
    expect(next.strip!.window).toEqual(first.strip!.window);
    expect(next.strip!.lanes["1988"].at).toBeNull();
    expect(printedFacts(lib, state("1433", "M12", "31")).strip).toBeNull();
  });

  it("prints three builds, then three converts when there is an ISO date", () => {
    const calls = (s: PrintedState) => printedFacts(lib, s).calls.split("\n");
    expect(calls(state("1433", "M09", "8"))).toHaveLength(3);
    expect(calls(state("1433", "M09", "8", "2026-12-21"))).toHaveLength(6);
    expect(calls(state("14x3", "M09", "8"))[0]).toContain("NaN");
  });
});

describe("the Printed Bangla Date Check's arguments", () => {
  it("opens on the first preset, and keeps an ISO date to the reader's own", () => {
    expect(isSeeded({})).toBe(false);
    expect(matchPreset(readArgs({}))).toBe("two-rules");
    expect(readArgs({ year: 1433, monthCode: "M09", day: 8 })).toEqual(
      state("1433", "M09", "8"),
    );
  });

  it("round-trips every preset", () => {
    for (const preset of PRINTED_PRESETS) {
      const opened = readArgs({ preset: preset.id });
      expect(matchPreset(opened)).toBe(preset.id);
      expect(readArgs(permalinkOf(opened))).toEqual(opened);
    }
  });
});
