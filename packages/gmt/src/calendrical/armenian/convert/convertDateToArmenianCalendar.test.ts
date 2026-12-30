import { describe, expect, it } from "vitest";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromArmenianCalendarYear } from "./buildDateFromArmenianCalendarYear";
import { convertDateToArmenianCalendar } from "./convertDateToArmenianCalendar";

describe("convertDateToArmenianCalendar", () => {
  it("reads 2026-12-18 as 1476 M06 1 with every field", () => {
    expect(convertDateToArmenianCalendar("2026-12-18")).toEqual({
      year: 1476,
      month: 6,
      monthCode: "M06",
      day: 1,
      dayOfYear: 151,
      daysInMonth: 30,
      daysInYear: 365,
      monthsInYear: 13,
      inLeapYear: false,
    });
  });

  it.each`
    iso                | year       | monthCode | day   | dayOfYear | daysInMonth
    ${"2027-07-20"}    | ${1476}    | ${"M13"}  | ${5}  | ${365}    | ${5}
    ${"2027-07-21"}    | ${1477}    | ${"M01"}  | ${1}  | ${1}      | ${30}
    ${"0552-07-13"}    | ${1}       | ${"M01"}  | ${1}  | ${1}      | ${30}
    ${"0552-07-12"}    | ${0}       | ${"M13"}  | ${5}  | ${365}    | ${5}
    ${"2026-07-15"}    | ${1475}    | ${"M12"}  | ${30} | ${360}    | ${30}
    ${"2026-07-20"}    | ${1475}    | ${"M13"}  | ${5}  | ${365}    | ${5}
    ${"2027-07-16"}    | ${1476}    | ${"M13"}  | ${1}  | ${361}    | ${5}
    ${"1970-01-01"}    | ${1419}    | ${"M06"}  | ${1}  | ${151}    | ${30}
    ${"2024-02-29"}    | ${1473}    | ${"M08"}  | ${13} | ${223}    | ${30}
    ${"-271821-04-19"} | ${-272554} | ${"M10"}  | ${25} | ${295}    | ${30}
    ${"+275760-09-13"} | ${275392}  | ${"M01"}  | ${6}  | ${6}      | ${30}
  `(
    "reads $iso as $year $monthCode $day",
    ({ iso, year, monthCode, day, dayOfYear, daysInMonth }) => {
      expect(convertDateToArmenianCalendar(iso)).toMatchObject({
        year,
        monthCode,
        day,
        dayOfYear,
        daysInMonth,
        month: Number(monthCode.slice(1)),
        daysInYear: 365,
        monthsInYear: 13,
        inLeapYear: false,
      });
    },
  );

  it.each`
    value
    ${"2024-02-30"}
    ${"2024-1-07"}
    ${"2024-01-07[u-ca=gregory]"}
    ${"2024-01-07T00:00"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToArmenianCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToArmenianCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns null for a number and an object", () => {
    expect(convertDateToArmenianCalendar(20240107 as never)).toBeNull();
    expect(convertDateToArmenianCalendar({} as never)).toBeNull();
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToArmenianCalendar("2026-12-18")).not.toBe(
      convertDateToArmenianCalendar("2026-12-18"),
    );
  });

  it("round-trips 500 seeded days through the build function", () => {
    let state = 2026;
    let checked = 0;
    const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1;
    for (let i = 0; i < 500; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const iso = isoDateString(
        MIN_EPOCH_DAY + Math.floor((state / 2 ** 32) * span),
      );
      const f = convertDateToArmenianCalendar(iso);
      expect(f).not.toBeNull();
      expect(
        buildDateFromArmenianCalendarYear(f!.year, f!.monthCode, f!.day),
      ).toBe(iso);
      checked++;
    }
    expect(checked).toBe(500);
  });
});
