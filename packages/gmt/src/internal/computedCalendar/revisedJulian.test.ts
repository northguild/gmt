import { describe, expect, it } from "vitest";
import { revisedJulianOracleCore } from "../../test/computedCalendar/revisedJulianCore";
import { revisedJulianRows } from "../../test/computedCalendar/revisedJulianRows";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import {
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
  epochDayOf as isoEpochDay,
  isoFieldsOf,
} from "../epochDay";
import {
  REVISED_JULIAN_CALENDAR,
  isRevisedJulianLeapYear,
  revisedJulianDaysInMonth,
  revisedJulianEpochDayOf,
  revisedJulianFieldsAt,
} from "./revisedJulian";

describeCalendarOracle("revised-julian", {
  ...revisedJulianOracleCore,
  rows: revisedJulianRows,
  // No row is printed in the source (it was not read); every row is derived from the leap rule.
  requirePublishedRow: false,
});

/** RJ 0-03-01 is ISO 0000-03-01 (the anchor RJ 1923-10-14 = ISO 1923-10-14 fixes the day count). */
const E_RJ = -719_468;
const CYCLE = 328_718;

describe("Revised Julian leap years", () => {
  it.each`
    year    | leap
    ${2000} | ${true}
    ${2400} | ${true}
    ${2900} | ${true}
    ${3300} | ${true}
    ${1500} | ${true}
    ${1100} | ${true}
    ${200}  | ${true}
    ${-300} | ${true}
    ${-700} | ${true}
    ${2024} | ${true}
    ${4}    | ${true}
    ${1600} | ${false}
    ${1700} | ${false}
    ${1800} | ${false}
    ${1900} | ${false}
    ${2100} | ${false}
    ${2800} | ${false}
    ${3200} | ${false}
    ${3600} | ${false}
    ${0}    | ${false}
    ${-100} | ${false}
    ${2023} | ${false}
  `("isRevisedJulianLeapYear($year) is $leap", ({ year, leap }) => {
    expect(isRevisedJulianLeapYear(year)).toBe(leap);
    expect(revisedJulianDaysInMonth(year, 2)).toBe(leap ? 29 : 28);
    expect(
      revisedJulianFieldsAt(revisedJulianEpochDayOf(year, 12, 31)),
    ).toMatchObject({
      daysInYear: leap ? 366 : 365,
      monthsInYear: 12,
      inLeapYear: leap,
    });
  });
});

describe("Revised Julian whole 900-year cycle", () => {
  it("round-trips every day of one cycle and keeps each year's span consistent", () => {
    let bad = 0;
    let previousDayOfYear = 0;
    for (let r = 0; r < CYCLE; r += 1) {
      const e = E_RJ + r;
      const f = revisedJulianFieldsAt(e);
      if (revisedJulianEpochDayOf(f.year, f.month, f.day) !== e) bad += 1;
      if (f.day < 1 || f.day > f.daysInMonth) bad += 1;
      if (
        r > 0 &&
        f.dayOfYear !==
          (f.month === 1 && f.day === 1 ? 1 : previousDayOfYear + 1)
      ) {
        bad += 1;
      }
      previousDayOfYear = f.dayOfYear;
    }
    expect(bad).toBe(0);
  });

  it("is periodic: a cycle later is 900 years later with the same month and day", () => {
    let bad = 0;
    for (let r = 0; r < CYCLE; r += 97) {
      const a = revisedJulianFieldsAt(E_RJ + r);
      const b = revisedJulianFieldsAt(E_RJ + r + CYCLE);
      if (b.year !== a.year + 900 || b.month !== a.month || b.day !== a.day) {
        bad += 1;
      }
    }
    expect(bad).toBe(0);
  });
});

describe("Revised Julian agrees with the ISO calendar", () => {
  it("matches every day from ISO 1600-03-01 to 2800-02-28", () => {
    const first = isoEpochDay(1600, 3, 1);
    const last = isoEpochDay(2800, 2, 28);
    expect(last - first + 1).toBe(438_290);
    let bad = 0;
    for (let e = first; e <= last; e += 1) {
      const f = revisedJulianFieldsAt(e);
      const [y, m, d] = isoFieldsOf(e);
      if (f.year !== y || f.month !== m || f.day !== d) {
        bad += 1;
      }
    }
    expect(bad).toBe(0);
  });

  it("matches every day from ISO 2900-03-01 to 3200-02-28", () => {
    let bad = 0;
    for (
      let e = isoEpochDay(2900, 3, 1);
      e <= isoEpochDay(3200, 2, 28);
      e += 1
    ) {
      const f = revisedJulianFieldsAt(e);
      const [y, m, d] = isoFieldsOf(e);
      if (f.year !== y || f.month !== m || f.day !== d) {
        bad += 1;
      }
    }
    expect(bad).toBe(0);
  });

  it("does not match ISO 2800-02-29, the first divergence", () => {
    expect(revisedJulianFieldsAt(isoEpochDay(2800, 2, 29))).toMatchObject({
      year: 2800,
      month: 3,
      day: 1,
    });
  });
});

describe("Revised Julian negative years", () => {
  it.each`
    label               | start
    ${"RJ 0 M02 28"}    | ${revisedJulianEpochDayOf(0, 2, 28)}
    ${"RJ -300 M02 29"} | ${revisedJulianEpochDayOf(-300, 2, 29)}
  `("walks 2922 days around $label one day at a time", ({ start }) => {
    let bad = 0;
    let previous = revisedJulianFieldsAt(start - 1461);
    for (let e = start - 1460; e <= start + 1461; e += 1) {
      const f = revisedJulianFieldsAt(e);
      const nextDay =
        f.year === previous.year && f.month === previous.month
          ? f.day === previous.day + 1
          : f.day === 1;
      if (!nextDay || revisedJulianEpochDayOf(f.year, f.month, f.day) !== e) {
        bad += 1;
      }
      previous = f;
    }
    expect(bad).toBe(0);
  });

  it("reads RJ -300 M02 29 as a real day and RJ -299 M02 29 as absent", () => {
    expect(revisedJulianDaysInMonth(-300, 2)).toBe(29);
    expect(revisedJulianDaysInMonth(-299, 2)).toBe(28);
  });
});

describe("Revised Julian calendar members", () => {
  it("accepts M01 to M12 only", () => {
    expect(
      REVISED_JULIAN_CALENDAR.ordinalOfMonthCode(2024, "M12", "reject"),
    ).toBe(12);
    expect(() =>
      REVISED_JULIAN_CALENDAR.ordinalOfMonthCode(2024, "M13", "reject"),
    ).toThrow(RangeError);
    expect(() =>
      REVISED_JULIAN_CALENDAR.ordinalOfMonthCode(2024, "M05L", "reject"),
    ).toThrow(RangeError);
  });

  it("balances months and counts months between on 12y + m - 1", () => {
    expect(REVISED_JULIAN_CALENDAR.balanceMonth(2024, 14)).toEqual({
      year: 2025,
      month: 2,
    });
    expect(REVISED_JULIAN_CALENDAR.balanceMonth(2024, 0)).toEqual({
      year: 2023,
      month: 12,
    });
    expect(REVISED_JULIAN_CALENDAR.monthsBetween(2023, 11, 2025, 2)).toBe(15);
  });
});

describe("Revised Julian core range", () => {
  it.each`
    epochDay
    ${MIN_EPOCH_DAY - 1}
    ${MAX_EPOCH_DAY + 1}
  `("revisedJulianFieldsAt($epochDay) throws RangeError", ({ epochDay }) => {
    expect(() => revisedJulianFieldsAt(epochDay)).toThrow(RangeError);
  });

  it.each`
    epochDay
    ${MIN_EPOCH_DAY}
    ${MAX_EPOCH_DAY}
  `("revisedJulianFieldsAt($epochDay) reads the range end", ({ epochDay }) => {
    const fields = revisedJulianFieldsAt(epochDay);

    expect(fields.day).toBeGreaterThan(0);
    expect(revisedJulianEpochDayOf(fields.year, fields.month, fields.day)).toBe(
      epochDay,
    );
  });
});
