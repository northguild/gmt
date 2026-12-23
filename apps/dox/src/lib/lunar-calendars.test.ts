import { LUNISOLAR_CALENDARS } from "./calendar-systems";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import {
  LUNAR_CALENDARS,
  lunarRow,
  type LunarCalendarId,
} from "./lunar-calendars";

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

  it("keeps the two Temporal calendars first, in the order the chips already show them", () => {
    expect(LUNAR_CALENDARS.slice(0, 2).map((r) => r.id)).toEqual([
      ...LUNISOLAR_CALENDARS,
    ]);
  });

  it("reaches the two Temporal calendars through the plain functions and the others through their modules", () => {
    expect(LUNAR_CALENDARS.map((r) => [r.id, r.source])).toEqual([
      ["chinese", "system"],
      ["dangi", "system"],
      ["vietnamese", "calendrical"],
      ["burmese", "calendrical"],
      ["khmer-lunar", "calendrical"],
      ["lao-lunar", "calendrical"],
      ["thai-lunar", "calendrical"],
      ["tibetan", "calendrical"],
      ["mongolian", "calendrical"],
    ]);
  });

  it("names each year start and gives the calendrical calendars a start year", () => {
    expect(LUNAR_CALENDARS.map((r) => r.yearStart)).toEqual([
      "Chinese New Year",
      "Seollal",
      "Tết",
      "Lunar year start",
      "Lunar year start",
      "Lunar year start",
      "Lunar year start",
      "Losar",
      "Tsagaan Sar",
    ]);
    expect(LUNAR_CALENDARS.map((r) => r.since?.year ?? null)).toEqual([
      null,
      null,
      1968,
      1312,
      null,
      null,
      null,
      1927,
      1989,
    ]);
  });

  it("finds a row by id and throws for an id with none", () => {
    expect(lunarRow("dangi").label).toBe("Korean");
    expect(() => lunarRow("nope" as never)).toThrow(/nope/);
  });
});
