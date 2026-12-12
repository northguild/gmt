import { describe, expect, it } from "vitest";
import { MAX_EPOCH_DAY } from "../epochDay";
import { computedDateAdd, computedDateUntil } from "./arithmetic";
import type { ComputedCalendar } from "./contract";
import { JULIAN_CALENDAR } from "./julian";
import { monthCodeKey } from "./monthCode";

/** A test-only calendar of 12 months of 30 days: epoch day = (year * 12 + month - 1) * 30 + day - 1. */
const FIXED: ComputedCalendar = {
  fieldsAt(epochDay) {
    const months = Math.floor(epochDay / 30);
    const year = Math.floor(months / 12);
    const month = months - year * 12 + 1;
    return {
      year,
      month,
      monthCode: `M${String(month).padStart(2, "0")}`,
      day: epochDay - months * 30 + 1,
    };
  },
  ordinalOfMonthCode(_year, monthCode, overflow) {
    const month = Number(monthCode.slice(1, 3));
    if (monthCode.length !== 3 || month > 12) {
      if (overflow === "reject") {
        throw new RangeError("no such month");
      }
      return 12;
    }
    return month;
  },
  monthCodeKey,
  daysInMonth: () => 30,
  epochDayOf: (year, month, day) => (year * 12 + month - 1) * 30 + day - 1,
  balanceMonth(year, month) {
    const index = year * 12 + month - 1;
    const resolvedYear = Math.floor(index / 12);
    return { year: resolvedYear, month: index - resolvedYear * 12 + 1 };
  },
  monthsBetween: (year0, month0, year1, month1) =>
    (year1 - year0) * 12 + month1 - month0,
};

const ZERO = { years: 0, months: 0, weeks: 0, days: 0 };

function at(year: number, month: number, day: number): number {
  return FIXED.epochDayOf(year, month, day);
}

describe("computedDateAdd", () => {
  it.each`
    start         | duration                            | expected
    ${[1, 1, 30]} | ${{ months: 1 }}                    | ${[1, 2, 30]}
    ${[1, 12, 1]} | ${{ months: 1 }}                    | ${[2, 1, 1]}
    ${[2, 1, 1]}  | ${{ months: -1 }}                   | ${[1, 12, 1]}
    ${[1, 1, 1]}  | ${{ years: 1, weeks: 1, days: -2 }} | ${[2, 1, 6]}
  `(
    "adds $duration to $start giving $expected",
    ({ start, duration, expected }) => {
      const result = computedDateAdd(
        FIXED,
        at(start[0], start[1], start[2]),
        { ...ZERO, ...duration },
        "constrain",
      );
      expect(result).toBe(at(expected[0], expected[1], expected[2]));
    },
  );

  it("throws RangeError for a result one day past MAX_EPOCH_DAY", () => {
    expect(() =>
      computedDateAdd(FIXED, MAX_EPOCH_DAY, { ...ZERO, days: 1 }, "constrain"),
    ).toThrow(RangeError);
  });

  it("keeps a result on MAX_EPOCH_DAY itself", () => {
    expect(
      computedDateAdd(FIXED, MAX_EPOCH_DAY - 1, { ...ZERO, days: 1 }, "reject"),
    ).toBe(MAX_EPOCH_DAY);
  });
});

describe("computedDateUntil", () => {
  it.each`
    from          | to            | unit      | expected
    ${[1, 1, 15]} | ${[2, 3, 14]} | ${"year"} | ${{ years: 1, months: 1, weeks: 0, days: 29 }}
    ${[2, 3, 14]} | ${[1, 1, 15]} | ${"year"} | ${{ years: -1, months: -1, weeks: 0, days: -29 }}
    ${[1, 1, 1]}  | ${[1, 1, 1]}  | ${"year"} | ${{ years: 0, months: 0, weeks: 0, days: 0 }}
    ${[1, 1, 1]}  | ${[1, 1, 1]}  | ${"week"} | ${{ years: 0, months: 0, weeks: 0, days: 0 }}
    ${[1, 1, 1]}  | ${[1, 1, 20]} | ${"week"} | ${{ years: 0, months: 0, weeks: 2, days: 5 }}
  `(
    "from $from to $to by $unit gives $expected",
    ({ from, to, unit, expected }) => {
      const result = computedDateUntil(
        FIXED,
        at(from[0], from[1], from[2]),
        at(to[0], to[1], to[2]),
        unit,
      );
      expect(result).toEqual(expected);
      for (const value of Object.values(result)) {
        expect(Object.is(value, -0)).toBe(false);
      }
    },
  );
});

/*
 * The same algorithms on the Julian calendar, whose months are uneven (28 or 29 to 31 days). The
 * expected values are derived by hand from Intl era/monthCode §4.1.18 (add: years keep the month
 * code, months balance, the day clamps to the target month, `reject` throws on a clamp) and §4.1.19
 * (until: whole years and months found with the unclamped day, then the days from the clamped
 * base). Julian leap years are every fourth year, so 2024 and 1900 have a 29 February and 2023,
 * 2025 and 1901 do not. Julian has no leap month, so step 7's constrained-ordinal correction
 * reduces to comparing the month ordinal with the unclamped day.
 */
const julianDay = (year: number, month: number, day: number): number =>
  JULIAN_CALENDAR.epochDayOf(year, month, day);

describe("computedDateAdd on the Julian calendar", () => {
  it.each`
    start             | duration                   | expected
    ${[2023, 1, 31]}  | ${{ months: 1 }}           | ${[2023, 2, 28]}
    ${[2024, 1, 31]}  | ${{ months: 1 }}           | ${[2024, 2, 29]}
    ${[1900, 1, 31]}  | ${{ months: 1 }}           | ${[1900, 2, 29]}
    ${[2024, 2, 29]}  | ${{ years: 1 }}            | ${[2025, 2, 28]}
    ${[2024, 2, 29]}  | ${{ years: 4 }}            | ${[2028, 2, 29]}
    ${[2023, 12, 15]} | ${{ months: 2 }}           | ${[2024, 2, 15]}
    ${[2024, 3, 31]}  | ${{ months: -1 }}          | ${[2024, 2, 29]}
    ${[2023, 3, 31]}  | ${{ months: -1, days: 1 }} | ${[2023, 3, 1]}
  `(
    "adds $duration to Julian $start giving $expected under constrain",
    ({ start, duration, expected }) => {
      const result = computedDateAdd(
        JULIAN_CALENDAR,
        julianDay(start[0], start[1], start[2]),
        { ...ZERO, ...duration },
        "constrain",
      );
      expect(result).toBe(julianDay(expected[0], expected[1], expected[2]));
    },
  );

  it.each`
    start            | duration
    ${[2023, 1, 31]} | ${{ months: 1 }}
    ${[2024, 2, 29]} | ${{ years: 1 }}
    ${[1900, 2, 29]} | ${{ years: 1 }}
  `(
    "adds $duration to Julian $start throwing RangeError under reject",
    ({ start, duration }) => {
      expect(() =>
        computedDateAdd(
          JULIAN_CALENDAR,
          julianDay(start[0], start[1], start[2]),
          { ...ZERO, ...duration },
          "reject",
        ),
      ).toThrow(RangeError);
    },
  );

  it("keeps 1900-02-29 Julian through four years under reject", () => {
    expect(
      computedDateAdd(
        JULIAN_CALENDAR,
        julianDay(1900, 2, 29),
        { ...ZERO, years: 4 },
        "reject",
      ),
    ).toBe(julianDay(1904, 2, 29));
  });
});

describe("computedDateUntil on the Julian calendar", () => {
  it.each`
    from             | to               | expected
    ${[2024, 2, 29]} | ${[2025, 2, 28]} | ${{ years: 0, months: 11, weeks: 0, days: 30 }}
    ${[2025, 2, 28]} | ${[2024, 2, 29]} | ${{ years: 0, months: -11, weeks: 0, days: -28 }}
    ${[2023, 1, 31]} | ${[2023, 3, 1]}  | ${{ years: 0, months: 1, weeks: 0, days: 1 }}
    ${[2024, 1, 31]} | ${[2024, 3, 1]}  | ${{ years: 0, months: 1, weeks: 0, days: 1 }}
    ${[1900, 2, 29]} | ${[1901, 2, 28]} | ${{ years: 0, months: 11, weeks: 0, days: 30 }}
    ${[1900, 2, 29]} | ${[1904, 2, 29]} | ${{ years: 4, months: 0, weeks: 0, days: 0 }}
  `(
    "from Julian $from to $to by year gives $expected",
    ({ from, to, expected }) => {
      const result = computedDateUntil(
        JULIAN_CALENDAR,
        julianDay(from[0], from[1], from[2]),
        julianDay(to[0], to[1], to[2]),
        "year",
      );
      expect(result).toEqual(expected);
      for (const value of Object.values(result)) {
        expect(Object.is(value, -0)).toBe(false);
      }
    },
  );
});
