import { CRESCENT_RANGE, UMALQURA_LAST_YEAR } from "./calendar-ranges";
import { loadCrescentLib, type CrescentLib } from "~/lib/crescent-lib";
import {
  CRESCENT_EXAMPLES,
  EXAMPLE_NOTE,
  monthLabel,
  PREDICTION_NOTE,
} from "./crescent-examples";

let lib: CrescentLib;
beforeAll(async () => {
  lib = await loadCrescentLib();
});

const CODES = Array.from(
  { length: 12 },
  (_, i) => `M${String(i + 1).padStart(2, "0")}`,
);

/** Whether the first day of each month of a year is the same day in the two Temporal calendars. */
const agreesWithCivil = (year: number): boolean =>
  CODES.every((code) => {
    const built = (calendar: "islamic-umalqura" | "islamic-civil") =>
      lib.buildCalendarDateFromYear(year, code, 1, calendar).split("[")[0];
    const day = built("islamic-civil");
    return day !== "" && built("islamic-umalqura") === day;
  });

describe("the examples", () => {
  it("has four, each with its own id and label", () => {
    expect(CRESCENT_EXAMPLES.map((e) => e.id)).toEqual([
      "kuala-lumpur",
      "anywhere-from-ground",
      "anywhere-from-centre",
      "western-sumatra",
    ]);
    expect(new Set(CRESCENT_EXAMPLES.map((e) => e.label)).size).toBe(4);
  });

  it("are each accepted by the library", () => {
    for (const { id, criterion } of CRESCENT_EXAMPLES) {
      expect(
        lib.crescent.convertDateToIslamicCrescentCalendar(
          "2026-02-19",
          criterion,
        ),
        id,
      ).not.toBeNull();
    }
  });
});

describe("the notes", () => {
  it("say whose choice the places are, and that the dates are computed", () => {
    expect(EXAMPLE_NOTE).toContain("chosen for this page");
    expect(PREDICTION_NOTE).toMatch(/computed.*announced date can differ/);
  });
});

describe("the calendar facts", () => {
  it("builds both ends of the range and nothing outside it", () => {
    const { criterion } = CRESCENT_EXAMPLES[0]!;
    const first = (year: number) =>
      lib.crescent.buildDateFromIslamicCrescentCalendarYear(
        year,
        "M01",
        1,
        criterion,
      );
    expect(first(CRESCENT_RANGE.firstYear)).not.toBe("");
    expect(first(CRESCENT_RANGE.lastYear)).not.toBe("");
    expect(first(CRESCENT_RANGE.firstYear - 1)).toBe("");
    expect(first(CRESCENT_RANGE.lastYear + 1)).toBe("");
  });

  it("finds Umm al-Qura equal to the civil calendar just after its table, not before", () => {
    expect(agreesWithCivil(UMALQURA_LAST_YEAR + 1)).toBe(true);
    const before = [0, 1, 2].map((back) => UMALQURA_LAST_YEAR - back);
    expect(before.some((year) => !agreesWithCivil(year))).toBe(true);
  });

  it("names Ramadan and Shawwal and leaves every other month as its code", () => {
    expect(monthLabel("M09")).toBe("M09 Ramadan");
    expect(monthLabel("M10")).toBe("M10 Shawwal");
    expect(CODES.filter((code) => monthLabel(code) === code)).toHaveLength(10);
  });
});
