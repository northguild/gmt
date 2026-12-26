import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import { winterFacts, winterWindow } from "./winter-2033-split";
import {
  lunarFrame,
  offsetOf,
  outsideText,
  OUTSIDE_SAMPLE,
  pagesOf,
} from "./winter-2033-split-view";

let lib: JapaneseLib;
beforeAll(async () => {
  lib = await loadJapaneseLib();
});

const lunar = (monthCode: string, day = "1") =>
  winterFacts(lib, { mode: "lunar", year: "2033", monthCode, day });
const frameOf = (monthCode: string, day?: string) => {
  const facts = lunar(monthCode, day);
  if (facts.mode !== "lunar") throw new Error("not lunar");
  return lunarFrame(facts.reading);
};

describe("the lunar plates", () => {
  it("says whether the resolutions give one date", () => {
    expect(frameOf("M06").line).toBe("All three resolutions give this date.");
    expect(frameOf("M08", "15")).toMatchObject({
      differs: "both",
      line: "The resolutions give different dates.",
    });
  });

  it("says no date where a resolution has none, and signals a refused field", () => {
    expect(frameOf("M11L").plates.map((p) => p.top)).toEqual([
      "2033-12-22",
      "no date",
      "no date",
    ]);
    expect(frameOf("M13").plates.map((p) => p.state)).toEqual([
      "signal",
      "signal",
      "signal",
    ]);
  });
});

describe("the figure's pieces", () => {
  it("names one page for each resolution", () => {
    expect(pagesOf(null).map((p) => p.label)).toEqual([
      "Leap month 11",
      "Leap month 7",
      "Leap month 1",
    ]);
  });

  it("says which shown dates the figure does not hold", () => {
    const window = winterWindow(lib);
    const at = (date: string) =>
      outsideText(window, winterFacts(lib, { mode: "date", date }));
    expect(at("2033-12-22")).toBe("");
    expect(at("2025-07-25")).toBe("2025-07-25 is outside this figure.");
    expect(at("soon")).toBe("");
    expect(offsetOf(window, "2025-07-25")).toBeNull();
    expect(at("2025-07-25").length).toBeLessThan(OUTSIDE_SAMPLE.length);
  });
});
