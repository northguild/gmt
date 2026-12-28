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
