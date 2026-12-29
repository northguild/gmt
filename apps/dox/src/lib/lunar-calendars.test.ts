import { LUNISOLAR_CALENDARS } from "./calendar-systems";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import {
  LUNAR_CALENDARS,
  lunarDaysNote,
  lunarRow,
  lunarYearNote,
  type LunarCalendarId,
} from "./lunar-calendars";
import { calendarRangeLine, calendarRangeSentence } from "./calendar-range";
import { VIETNAMESE_RANGE } from "~/data/calendar-ranges";

describe("the lunar calendars", () => {
  it("has one row for every lunisolar calendar and every lunisolar-month calendar, once", () => {
    const monthIds = CALENDRICAL_CALENDARS.filter(
      (c) =>
        c.kind === "lunisolarMonth" ||
        c.kind === "lunisolarFortnight" ||
        c.kind === "buddhistFortnight" ||
        c.kind === "lunisolarPrintedDay",
    ).map((c) => c.id);
    const ids = LUNAR_CALENDARS.map((r) => r.id);
    expect([...ids].sort()).toEqual(
      [...LUNISOLAR_CALENDARS, ...monthIds].sort(),
    );
    expect(new Set(ids).size).toBe(ids.length);
    // A new id with no row fails the type check here.
    expectTypeOf<
      (typeof LUNAR_CALENDARS)[number]["id"]
    >().toEqualTypeOf<LunarCalendarId>();
  });

  it("lists the calendars by their labels", () => {
    expect(LUNAR_CALENDARS.map((r) => r.label)).toEqual([
      "Burmese",
      "Chinese",
      "Dangi (Korean)",
      "Khmer lunar",
      "Lao lunar",
      "Mongolian",
      "Thai lunar",
      "Tibetan",
      "Vietnamese",
    ]);
  });

  it("reaches the two Temporal calendars through the plain functions and the others through their modules", () => {
    expect(LUNAR_CALENDARS.map((r) => [r.id, r.source])).toEqual([
      ["burmese", "calendrical"],
      ["chinese", "system"],
      ["dangi", "system"],
      ["khmer-lunar", "calendrical"],
      ["lao-lunar", "calendrical"],
      ["mongolian", "calendrical"],
      ["thai-lunar", "calendrical"],
      ["tibetan", "calendrical"],
      ["vietnamese", "calendrical"],
    ]);
  });

  it("names each year start and gives the calendrical calendars a start year", () => {
    expect(LUNAR_CALENDARS.map((r) => r.yearStart)).toEqual([
      "Lunar year start",
      "Chinese New Year",
      "Seollal",
      "Lunar year start",
      "Lunar year start",
      "Tsagaan Sar",
      "Lunar year start",
      "Losar",
      "Tết",
    ]);
    expect(LUNAR_CALENDARS.map((r) => r.since?.year ?? null)).toEqual([
      1312,
      null,
      null,
      null,
      null,
      1989,
      null,
      1927,
      1968,
    ]);
  });

  it("finds a row by id and throws for an id with none", () => {
    expect(lunarRow("dangi").label).toBe("Dangi (Korean)");
    expect(() => lunarRow("nope" as never)).toThrow(/nope/);
  });
});

describe("where the Vietnamese calendar starts and ends", () => {
  const { first, last } = VIETNAMESE_RANGE;
  const line = `Vietnamese: no date in this calendar. ${calendarRangeSentence("vietnamese")}`;
  const since = lunarRow("vietnamese").since!.text;

  it("has a date on its first and last days, and none the day before or after", () => {
    expect(calendarRangeLine("vietnamese", last)).toBe("");
    expect(calendarRangeLine("vietnamese", "2103-02-07")).toBe(
      calendarRangeSentence("vietnamese"),
    );
    expect(calendarRangeLine("vietnamese", first)).toBe("");
    expect(calendarRangeLine("vietnamese", "1900-01-30")).toBe(
      calendarRangeSentence("vietnamese"),
    );
    expect([first, last]).toEqual(["1900-01-31", "2103-02-06"]);
  });

  it("says so for a year or a month past its end, and not before", () => {
    expect(lunarYearNote(["vietnamese"], 2102)).toBeNull();
    expect(lunarYearNote(["vietnamese"], 2103)).toBe(line);
    expect(
      lunarDaysNote(["vietnamese"], 2103, "2103-01-01", "2103-01-31"),
    ).toBeNull();
    expect(
      lunarDaysNote(["vietnamese"], 2103, "2103-02-01", "2103-02-28"),
    ).toBe(line);
    expect(lunarYearNote(["chinese"], 2103)).toBeNull();
  });

  it("says China's dates are given from its first day, and only that there is no date before it", () => {
    expect(lunarYearNote(["vietnamese"], 1899)).toBe(line);
    expect(lunarYearNote(["vietnamese"], 1900)).toBe(since);
    expect(lunarYearNote(["vietnamese"], 1899, 1900)).toBe(`${since} ${line}`);
    const days = (year: number, from: string, to: string) =>
      lunarDaysNote(["vietnamese"], year, from, to);
    expect(days(1899, "1899-12-01", "1899-12-31")).toBe(line);
    expect(days(1900, "1900-01-01", "1900-01-31")).toBe(`${since} ${line}`);
    expect(days(1900, "1900-02-01", "1900-02-28")).toBe(since);
  });
});

describe("a year before a calendar's first", () => {
  it("gives the line for no date alone, for every calendar that starts later", () => {
    const starts = LUNAR_CALENDARS.filter((c) => c.firstYear !== undefined);
    expect(starts.map((c) => c.id)).toEqual([
      "burmese",
      "khmer-lunar",
      "lao-lunar",
      "mongolian",
      "thai-lunar",
      "tibetan",
      "vietnamese",
    ]);
    for (const { id, label, firstYear, since } of starts) {
      expect(lunarYearNote([id], firstYear! - 1)).toBe(
        `${label}: no date in this calendar. ${calendarRangeSentence(id)}`,
      );
      expect(lunarYearNote([id], firstYear!)).toBe(since?.text ?? null);
    }
  });
});
