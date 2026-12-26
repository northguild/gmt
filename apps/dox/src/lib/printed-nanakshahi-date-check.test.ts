import { PRINTED_PRESETS } from "~/data/printed-nanakshahi-date-check-presets";
import { loadNanakshahiLib, type NanakshahiLib } from "./nanakshahi-lib";
import {
  isSeeded,
  lineOf,
  matchPreset,
  permalinkOf,
  printedFacts,
  readArgs,
} from "./printed-nanakshahi-date-check";
import { printedState } from "~/test/printed-date-cases";
import type { PrintedState } from "./printed-date-check";

let lib: NanakshahiLib;
beforeAll(async () => {
  lib = await loadNanakshahiLib();
});

const line = (s: PrintedState) => lineOf(printedFacts(lib, s));

const CALENDAR = "The Nanakshahi calendar of 2003";

describe("the Printed Nanakshahi Date Check's facts", () => {
  it.each([
    ["555", "M12", "31", "2024-03-13"],
    ["558", "M01", "1", "2026-03-14"],
    ["530", "M01", "1", "1998-03-14"],
    ["0", "M01", "1", "1468-03-14"],
    ["-1", "M01", "1", "1467-03-14"],
    ["556", "M12", "31", ""],
    ["558", "M10", "45", ""],
    ["275000", "M01", "1", ""],
  ])("builds %s %s %s", (year, monthCode, day, iso) => {
    expect(printedFacts(lib, printedState(year, monthCode, day)).isos).toEqual([
      iso,
    ]);
  });

  it.each([
    ["leap-day-pair", `${CALENDAR} gives this pair.`],
    ["one-day-apart", `${CALENDAR} does not give this pair.`],
    ["no-iso-date", `${CALENDAR} gives this ISO date.`],
    ["no-such-day", `${CALENDAR} has no such day in 556.`],
    ["new-calendar-year", `${CALENDAR} gives this pair.`],
  ])("says what preset %s gives", (preset, sentence) => {
    expect(line(readArgs({ preset }))).toBe(sentence);
  });

  it("says when the year or the day is no whole number", () => {
    expect(line(printedState("55x", "M01", "1"))).toBe(
      "⟨ NO SIGNAL — invalid input ⟩",
    );
    expect(line(printedState("555", "M01", "1.5"))).toBe(
      "⟨ NO SIGNAL — invalid input ⟩",
    );
  });

  it("refuses an ISO date the library does not read, and still builds", () => {
    const facts = printedFacts(
      lib,
      printedState("555", "M12", "31", "2024-02-30"),
    );
    expect(facts.answer.kind).toBe("refused-date");
    expect(lineOf(facts)).toBe("");
    expect(facts.isos).toEqual(["2024-03-13"]);
  });

  it("reads the typed ISO date as a Nanakshahi date", () => {
    const facts = printedFacts(
      lib,
      printedState("555", "M12", "29", "2024-03-12"),
    );
    expect(facts.readings[0]).toMatchObject({
      year: 555,
      monthCode: "M12",
      day: 30,
    });
  });

  it("draws sixteen days from a week before the ISO date", () => {
    const { strip } = printedFacts(
      lib,
      printedState("555", "M12", "31", "2024-03-13"),
    );
    const { dates } = strip!.window;
    expect(dates).toHaveLength(16);
    expect(dates[0]).toBe("2024-03-06");
    expect(dates[strip!.lanes["2003"].at!]).toBe("2024-03-13");
    expect(dates[strip!.paper.at!]).toBe("2024-03-13");
  });

  it("prints a build, then a convert when there is an ISO date", () => {
    const calls = (s: PrintedState) => printedFacts(lib, s).calls.split("\n");
    expect(calls(printedState("558", "M01", "1"))).toHaveLength(1);
    expect(calls(printedState("558", "M01", "1", "2026-03-14"))).toHaveLength(
      2,
    );
  });
});

describe("the Printed Nanakshahi Date Check's arguments", () => {
  it("opens on the first preset, and keeps an ISO date to the reader's own", () => {
    expect(isSeeded({})).toBe(false);
    expect(matchPreset(readArgs({}))).toBe("leap-day-pair");
    expect(readArgs({ year: 558, monthCode: "M10", day: 13 })).toEqual(
      printedState("558", "M10", "13"),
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
