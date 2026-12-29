import { LUNISOLAR_CALENDARS } from "./calendar-systems";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import {
  LUNAR_CALENDARS,
  lunarMonthNote,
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

describe("the end of the Vietnamese calendar", () => {
  const { last } = VIETNAMESE_RANGE;

  it("has a date on its last day and none the day after", () => {
    expect(calendarRangeLine("vietnamese", last)).toBe("");
    expect(calendarRangeLine("vietnamese", "2103-02-07")).toBe(
      calendarRangeSentence("vietnamese"),
    );
    expect(last).toBe("2103-02-06");
  });

  it("says so for a year or a month past it, and not before", () => {
    const line = `Vietnamese: no date in this calendar. ${calendarRangeSentence("vietnamese")}`;
    expect(lunarYearNote(["vietnamese"], 2102)).toBeNull();
    expect(lunarYearNote(["vietnamese"], 2103)).toBe(line);
    expect(lunarMonthNote(["vietnamese"], 2103, "2103-01-31")).toBeNull();
    expect(lunarMonthNote(["vietnamese"], 2103, "2103-02-28")).toBe(line);
    expect(lunarYearNote(["chinese"], 2103)).toBeNull();
  });
});
