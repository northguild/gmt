import { Temporal } from "./temporal";
import {
  addDateUnit,
  getDaysIntoDateUnit,
  getStartOfDateUnit,
  getStartOfNextDateUnit,
} from "./dateUnitHelpers";

describe("getStartOfDateUnit", () => {
  it.each`
    source          | unit         | expected
    ${"2024-03-13"} | ${"year"}    | ${"2024-01-01"}
    ${"2024-03-13"} | ${"month"}   | ${"2024-03-01"}
    ${"2024-03-13"} | ${"week"}    | ${"2024-03-11"}
    ${"2024-03-13"} | ${"day"}     | ${"2024-03-13"}
    ${"2024-03-13"} | ${"invalid"} | ${"2024-03-13"}
  `(
    "returns $expected for $source with unit $unit",
    ({ source, unit, expected }) => {
      const result = getStartOfDateUnit(Temporal.PlainDate.from(source), unit);
      expect(result.toString()).toBe(expected);
    },
  );

  it("returns Monday for week start of Sunday", () => {
    const sunday = Temporal.PlainDate.from("2024-03-17");
    expect(getStartOfDateUnit(sunday, "week").toString()).toBe("2024-03-11");
  });

  it("returns Monday for week start of Monday", () => {
    const monday = Temporal.PlainDate.from("2024-03-11");
    expect(getStartOfDateUnit(monday, "week").toString()).toBe("2024-03-11");
  });

  it("handles year start on January 1", () => {
    const jan1 = Temporal.PlainDate.from("2024-01-01");
    expect(getStartOfDateUnit(jan1, "year").toString()).toBe("2024-01-01");
  });

  it("handles leap year February 29", () => {
    const leap = Temporal.PlainDate.from("2024-02-29");
    expect(getStartOfDateUnit(leap, "year").toString()).toBe("2024-01-01");
    expect(getStartOfDateUnit(leap, "month").toString()).toBe("2024-02-01");
  });
});

describe("addDateUnit", () => {
  it.each`
    source          | unit       | amount | expected
    ${"2024-03-13"} | ${"year"}  | ${1}   | ${"2025-03-13"}
    ${"2024-03-13"} | ${"year"}  | ${-1}  | ${"2023-03-13"}
    ${"2024-03-13"} | ${"month"} | ${1}   | ${"2024-04-13"}
    ${"2024-03-13"} | ${"month"} | ${-1}  | ${"2024-02-13"}
    ${"2024-03-13"} | ${"week"}  | ${1}   | ${"2024-03-20"}
    ${"2024-03-13"} | ${"week"}  | ${-1}  | ${"2024-03-06"}
    ${"2024-03-13"} | ${"day"}   | ${1}   | ${"2024-03-14"}
    ${"2024-03-13"} | ${"day"}   | ${-1}  | ${"2024-03-12"}
    ${"2024-03-13"} | ${"day"}   | ${0}   | ${"2024-03-13"}
  `(
    "returns $expected for $source + $amount $unit",
    ({ source, unit, amount, expected }) => {
      const result = addDateUnit(Temporal.PlainDate.from(source), unit, amount);
      expect(result.toString()).toBe(expected);
    },
  );

  it("handles month overflow from January 31", () => {
    const jan31 = Temporal.PlainDate.from("2024-01-31");
    expect(addDateUnit(jan31, "month", 1).toString()).toBe("2024-02-29");
  });

  it("handles large week additions", () => {
    const base = Temporal.PlainDate.from("2024-03-13");
    expect(addDateUnit(base, "week", 52).toString()).toBe("2025-03-12");
  });
});

// The start of the unit after `source`'s, reached without materialising `source`'s own start.
describe("getStartOfNextDateUnit", () => {
  it.each`
    source             | unit       | expected           | description
    ${"2024-01-31"}    | ${"month"} | ${"2024-02-01"}    | ${"a month-end steps to the next month, not past it"}
    ${"2024-12-31"}    | ${"year"}  | ${"2025-01-01"}    | ${"the last day of a year"}
    ${"2024-03-17"}    | ${"week"}  | ${"2024-03-18"}    | ${"a Sunday's next Monday"}
    ${"2024-03-11"}    | ${"week"}  | ${"2024-03-18"}    | ${"a Monday's next Monday"}
    ${"2024-03-13"}    | ${"day"}   | ${"2024-03-14"}    | ${"the next day"}
    ${"-271821-04-19"} | ${"month"} | ${"-271821-05-01"} | ${"the first PlainDate, whose own month began before the range"}
    ${"-271821-04-19"} | ${"year"}  | ${"-271820-01-01"} | ${"the first PlainDate, whose own year began before the range"}
  `(
    "returns $expected for $source by $unit ($description)",
    ({ source, unit, expected }) => {
      const result = getStartOfNextDateUnit(
        Temporal.PlainDate.from(source),
        unit,
      );
      expect(result.toString()).toBe(expected);
    },
  );
});

// Whole days from the unit's start to `source`, read from the calendar fields: 2024-03-13 is the
// 73rd day of 2024 and a Wednesday (day 3 of a Monday-first week).
describe("getDaysIntoDateUnit", () => {
  it.each`
    source             | unit       | expected
    ${"2024-03-13"}    | ${"month"} | ${12}
    ${"2024-03-13"}    | ${"year"}  | ${72}
    ${"2024-03-13"}    | ${"week"}  | ${2}
    ${"2024-03-13"}    | ${"day"}   | ${0}
    ${"-271821-04-19"} | ${"month"} | ${18}
    ${"-271821-04-19"} | ${"year"}  | ${108}
    ${"-271821-04-19"} | ${"week"}  | ${0}
  `(
    "returns $expected days into the $unit for $source",
    ({ source, unit, expected }) => {
      expect(getDaysIntoDateUnit(Temporal.PlainDate.from(source), unit)).toBe(
        expected,
      );
    },
  );
});

// chinese and dangi read through the GMT engine. Expected dates are the lunisolar new year (M01 1)
// and month starts, read once from native Temporal on Node 26 and checked against the almanac
// (2024-02-10 is the Chinese New Year, 2027-02-06 falls on 12-30 of dangi 2026).
describe("lunisolar date units", () => {
  it.each`
    calendar     | source          | unit       | expected
    ${"chinese"} | ${"2024-07-10"} | ${"year"}  | ${"2024-02-10"}
    ${"chinese"} | ${"2024-07-10"} | ${"month"} | ${"2024-07-06"}
    ${"chinese"} | ${"2024-07-10"} | ${"week"}  | ${"2024-07-08"}
    ${"dangi"}   | ${"2027-02-06"} | ${"year"}  | ${"2026-02-17"}
    ${"dangi"}   | ${"2027-02-06"} | ${"month"} | ${"2027-01-08"}
    ${"chinese"} | ${"2001-06-20"} | ${"month"} | ${"2001-05-23"}
    ${"chinese"} | ${"2001-06-20"} | ${"year"}  | ${"2001-01-24"}
  `(
    "start of the $unit of $calendar $source is $expected",
    ({ calendar, source, unit, expected }) => {
      const date = Temporal.PlainDate.from(source).withCalendar(calendar);
      const result = getStartOfDateUnit(date, unit);
      expect(result.calendarId).toBe(calendar);
      expect(result.withCalendar("iso8601").toString()).toBe(expected);
    },
  );

  it.each`
    calendar     | source          | unit       | expected
    ${"chinese"} | ${"2024-07-10"} | ${"month"} | ${"2024-08-04"}
    ${"chinese"} | ${"2024-02-10"} | ${"month"} | ${"2024-03-10"}
    ${"dangi"}   | ${"2027-02-06"} | ${"year"}  | ${"2027-02-07"}
  `(
    "start of the next $unit after $calendar $source is $expected",
    ({ calendar, source, unit, expected }) => {
      const date = Temporal.PlainDate.from(source).withCalendar(calendar);
      expect(
        getStartOfNextDateUnit(date, unit).withCalendar("iso8601").toString(),
      ).toBe(expected);
    },
  );
});
