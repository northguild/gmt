/** The shared text helpers of the calendrical tools, against the real library. */
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { repeatedDayText } from "./calendrical-field-text";
import { rangeSentence } from "./calendar-range";
import {
  isoText,
  outsideSentence,
  printCalls,
  refusedSentence,
  sampleTexts,
  SIGNAL_TEXT,
  signalText,
} from "./calendrical-text";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("calendrical text", () => {
  it("writes the plain call and its answer", () => {
    const text = isoText(lib, "2024-01-07", "en");
    expect(text.result).toBe("January 7, 2024");
    expect(text.call).toContain('formatDate("2024-01-07", "en", ');
  });

  it("prints each call with what it returned", () => {
    expect(
      printCalls([
        { call: "a()", result: "x" },
        { call: "b()", result: "" },
      ]),
    ).toBe('a(); // "x"\nb(); // ""');
  });

  it("samples every row's texts with no empty text and no repeat", () => {
    const texts = sampleTexts(lib, ["en", "de"], ["2024-01-07", "2024-01-07"]);
    expect(Object.keys(texts).sort()).toEqual(
      ["iso", ...CALENDRICAL_CALENDARS.map((r) => r.id)].sort(),
    );
    for (const [row, list] of Object.entries(texts)) {
      expect(list).not.toContain("");
      expect(new Set(list).size).toBe(list.length);
      // A calendar with no format function has no text to reserve.
      expect(list.length > 1).toBe(
        row === "iso" || lib.adapters[row as "julian"].kind === "gregoryMonth",
      );
    }
  });
});

describe("repeatedDayText", () => {
  it.each([
    ["first", "first of two"],
    ["second", "second of two"],
    ["null", "printed once"],
    ["", ""],
  ])("writes the library's %j as %j", (value, text) => {
    expect(repeatedDayText(value)).toBe(text);
  });
});

describe("the shared answer texts", () => {
  it("writes the signal text with and without a reason", () => {
    expect(SIGNAL_TEXT).toBe("⟨ NO SIGNAL ⟩");
    expect(signalText("no reading")).toBe("⟨ NO SIGNAL — no reading ⟩");
  });

  it("says what the library refused", () => {
    expect(refusedSentence("year")).toBe("The library cannot read this year.");
    expect(refusedSentence("Long Count")).toBe(
      "The library cannot read this Long Count.",
    );
  });

  it("states a calendar's range, alone and beside a year past it", () => {
    expect(rangeSentence(172, 361)).toBe(
      "This calendar has dates from 172 to 361.",
    );
    expect(outsideSentence("2015-03-21", "2205-03-20")).toBe(
      "That year has no date in this calendar. This calendar has dates from 2015-03-21 to 2205-03-20.",
    );
  });
});
