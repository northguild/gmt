import { describe, expect, it } from "vitest";
import { decodeTithiMonths } from "../lunisolar/tithiMonthTable";
import { encodedTithiMonth } from "../lunisolar/testHelpers";
import { computedDateAdd, computedDateUntil } from "./arithmetic";
import { joinTithi, splitTithi, tithiMonthsCalendar } from "./tithiMonths";

/*
 * A table that starts at month 6 of year 1145, on epoch day 1000: seven months of 1145, then the 13
 * of 1146, whose leap month has the table digit 8: it comes before the common month 8, so its code
 * is M07L. The calendar's range starts inside the first month and ends inside the last.
 *
 * | index | month     | first day | days | skipped | repeated |
 * | 0     | 1145 M06  | 1000      | 29   | 1       |          |
 * | 1     | 1145 M07  | 1029      | 30   | 3       | 15       |
 * | 2     | 1145 M08  | 1059      | 30   | 7, 20   | 1, 30    |
 * | 3-19  | plain     | 1089 + 30 per month                  |
 */
const PACKED =
  encodedTithiMonth([1]) +
  encodedTithiMonth([3], [15]) +
  encodedTithiMonth([7, 20], [1, 30]) +
  encodedTithiMonth().repeat(17);
const FIRST = 1010;
const LAST = 1590;

const table = decodeTithiMonths(PACKED, "08", 1000, 1145, 6);
const calendar = tithiMonthsCalendar({
  firstEpochDay: FIRST,
  lastEpochDay: LAST,
  months: () => table,
});

describe("tithiMonthsCalendar", () => {
  it("does not decode the table until a date is read", () => {
    let calls = 0;
    const lazy = tithiMonthsCalendar({
      firstEpochDay: FIRST,
      lastEpochDay: LAST,
      months: () => {
        calls += 1;
        return table;
      },
    });
    expect(calls).toBe(0);
    lazy.fieldsAt(FIRST);
    expect(calls).toBeGreaterThan(0);
  });

  it.each`
    epochDay | year    | monthNumber | monthCode | isLeap   | tithi | repeatedDay
    ${1010}  | ${1145} | ${6}        | ${"M06"}  | ${false} | ${12} | ${null}
    ${1029}  | ${1145} | ${7}        | ${"M07"}  | ${false} | ${1}  | ${null}
    ${1030}  | ${1145} | ${7}        | ${"M07"}  | ${false} | ${2}  | ${null}
    ${1031}  | ${1145} | ${7}        | ${"M07"}  | ${false} | ${4}  | ${null}
    ${1042}  | ${1145} | ${7}        | ${"M07"}  | ${false} | ${15} | ${"first"}
    ${1043}  | ${1145} | ${7}        | ${"M07"}  | ${false} | ${15} | ${"second"}
    ${1044}  | ${1145} | ${7}        | ${"M07"}  | ${false} | ${16} | ${null}
    ${1059}  | ${1145} | ${8}        | ${"M08"}  | ${false} | ${1}  | ${"first"}
    ${1060}  | ${1145} | ${8}        | ${"M08"}  | ${false} | ${1}  | ${"second"}
    ${1066}  | ${1145} | ${8}        | ${"M08"}  | ${false} | ${8}  | ${null}
    ${1078}  | ${1145} | ${8}        | ${"M08"}  | ${false} | ${21} | ${null}
    ${1087}  | ${1145} | ${8}        | ${"M08"}  | ${false} | ${30} | ${"first"}
    ${1088}  | ${1145} | ${8}        | ${"M08"}  | ${false} | ${30} | ${"second"}
    ${1209}  | ${1146} | ${1}        | ${"M01"}  | ${false} | ${1}  | ${null}
    ${1419}  | ${1146} | ${8}        | ${"M07L"} | ${true}  | ${1}  | ${null}
    ${1449}  | ${1146} | ${8}        | ${"M08"}  | ${false} | ${1}  | ${null}
  `(
    "reads day $epochDay as $year $monthCode tithi $tithi, $repeatedDay",
    ({ epochDay, ...expected }) => {
      expect(calendar.dayAt(epochDay)).toMatchObject(expected);
    },
  );

  it("gives the contract's fields, with the ordinal month and the sort key as day", () => {
    expect(calendar.fieldsAt(1043)).toEqual({
      year: 1145,
      month: 2,
      monthCode: "M07",
      day: 31,
    });
  });

  it("reads every day of the range back from its fields, days in order", () => {
    const problems: number[] = [];
    let previous = [0, 0, 0];
    for (let day = FIRST; day <= LAST; day++) {
      const { year, month: ordinal, day: key } = calendar.fieldsAt(day);
      const next = [year, ordinal, key];
      const later =
        year > previous[0] ||
        (year === previous[0] &&
          (ordinal > previous[1] ||
            (ordinal === previous[1] && key > previous[2])));
      if (!later || calendar.epochDayOf(year, ordinal, key) !== day) {
        problems.push(day);
      }
      previous = next;
    }
    expect(problems).toEqual([]);
  });

  it.each`
    label                           | epochDay
    ${"the day before the range"}   | ${FIRST - 1}
    ${"the table's first day"}      | ${1000}
    ${"the day after the range"}    | ${LAST + 1}
    ${"a day before the table"}     | ${999}
    ${"a day after the table"}      | ${5000}
    ${"a day that is not a number"} | ${Number.NaN}
  `("throws RangeError for $label", ({ epochDay }) => {
    expect(() => calendar.fieldsAt(epochDay)).toThrow(RangeError);
    expect(() => calendar.dayAt(epochDay)).toThrow(RangeError);
  });

  it.each`
    year    | month | key   | epochDay | regulated | why
    ${1145} | ${2}  | ${8}  | ${1031}  | ${8}      | ${"tithi 4"}
    ${1145} | ${2}  | ${30} | ${1042}  | ${30}     | ${"the first 15"}
    ${1145} | ${2}  | ${31} | ${1043}  | ${31}     | ${"the second 15"}
    ${1145} | ${2}  | ${6}  | ${1030}  | ${4}      | ${"skipped 3: tithi 2"}
    ${1145} | ${2}  | ${7}  | ${1030}  | ${4}      | ${"a second 3 that is skipped: tithi 2"}
    ${1145} | ${2}  | ${9}  | ${1031}  | ${8}      | ${"a second 4 that has one day"}
    ${1145} | ${1}  | ${2}  | ${1000}  | ${4}      | ${"skipped 1: the first day, tithi 2"}
    ${1145} | ${3}  | ${3}  | ${1060}  | ${3}      | ${"the second 1"}
    ${1145} | ${3}  | ${14} | ${1065}  | ${12}     | ${"skipped 7: tithi 6"}
    ${1145} | ${3}  | ${40} | ${1077}  | ${38}     | ${"skipped 20: tithi 19"}
    ${1145} | ${3}  | ${61} | ${1088}  | ${61}     | ${"the second 30"}
  `(
    "puts $year month $month key $key on day $epochDay, key $regulated ($why)",
    ({ year, month: ordinal, key, epochDay, regulated }) => {
      expect(calendar.epochDayOf(year, ordinal, key)).toBe(epochDay);
      expect(calendar.regulateDay(year, ordinal, key, "constrain")).toBe(
        regulated,
      );
      if (regulated === key) {
        expect(calendar.regulateDay(year, ordinal, key, "reject")).toBe(key);
      } else {
        expect(() =>
          calendar.regulateDay(year, ordinal, key, "reject"),
        ).toThrow(RangeError);
      }
    },
  );

  it.each`
    year    | code      | ordinal
    ${1145} | ${"M06"}  | ${1}
    ${1145} | ${"M12"}  | ${7}
    ${1146} | ${"M01"}  | ${1}
    ${1146} | ${"M07L"} | ${8}
    ${1146} | ${"M08"}  | ${9}
    ${1146} | ${"M12"}  | ${13}
  `("places $code of $year at $ordinal", ({ year, code, ordinal }) => {
    expect(calendar.ordinalOfMonthCode(year, code, "reject")).toBe(ordinal);
    expect(calendar.ordinalOfMonthCode(year, code, "constrain")).toBe(ordinal);
  });

  it("moves a leap month the year lacks to the common month only under constrain", () => {
    expect(calendar.ordinalOfMonthCode(1145, "M07L", "constrain")).toBe(3);
    expect(() => calendar.ordinalOfMonthCode(1145, "M07L", "reject")).toThrow(
      RangeError,
    );
  });

  it.each`
    year    | code      | why
    ${1145} | ${"M05"}  | ${"before the table's first month"}
    ${1145} | ${"M04L"} | ${"a leap month before the table's first month"}
    ${1144} | ${"M06"}  | ${"a year before the table"}
    ${1147} | ${"M06"}  | ${"a year after the table"}
    ${1146} | ${"M13"}  | ${"month 13"}
    ${1146} | ${"M1"}   | ${"not a month code"}
  `("has no $code in $year ($why)", ({ year, code }) => {
    expect(() => calendar.ordinalOfMonthCode(year, code, "constrain")).toThrow(
      RangeError,
    );
  });

  it("counts months across years", () => {
    expect(calendar.monthsBetween(1145, 1, 1146, 1)).toBe(7);
    expect(calendar.monthsBetween(1146, 13, 1145, 1)).toBe(-19);
    expect(calendar.balanceMonth(1145, 8)).toEqual({ year: 1146, month: 1 });
    expect(calendar.balanceMonth(1146, 0)).toEqual({ year: 1145, month: 7 });
    expect(calendar.balanceMonth(1146, 13)).toEqual({ year: 1146, month: 13 });
    expect(calendar.daysInMonth(1145, 1)).toBe(29);
    expect(calendar.daysInMonth(1146, 13)).toBe(30);
  });

  it.each`
    year    | month | why
    ${1145} | ${0}  | ${"before the table's first month"}
    ${1146} | ${14} | ${"after the table's last month"}
    ${1144} | ${1}  | ${"a year before the table"}
    ${1147} | ${1}  | ${"a year after the table"}
  `(
    "throws RangeError for month $month of $year ($why)",
    ({ year, month: ordinal }) => {
      expect(() => calendar.balanceMonth(year, ordinal)).toThrow(RangeError);
      expect(() => calendar.daysInMonth(year, ordinal)).toThrow(RangeError);
      expect(() => calendar.epochDayOf(year, ordinal, 2)).toThrow(RangeError);
    },
  );

  it.each`
    year    | code      | tithi | second   | epochDay
    ${1145} | ${"M06"}  | ${12} | ${false} | ${1010}
    ${1145} | ${"M07"}  | ${15} | ${false} | ${1042}
    ${1145} | ${"M07"}  | ${15} | ${true}  | ${1043}
    ${1146} | ${"M07L"} | ${1}  | ${false} | ${1419}
  `(
    "builds $year $code tithi $tithi, second $second, as day $epochDay",
    ({ year, code, tithi, second, epochDay }) => {
      expect(calendar.epochDayOfTithi(year, code, tithi, second)).toBe(
        epochDay,
      );
    },
  );

  it.each`
    year    | code      | tithi | second   | why
    ${1145} | ${"M07"}  | ${3}  | ${false} | ${"a skipped tithi"}
    ${1145} | ${"M07"}  | ${4}  | ${true}  | ${"a second day of a tithi with one"}
    ${1145} | ${"M07L"} | ${1}  | ${false} | ${"no such leap month"}
    ${1145} | ${"M06"}  | ${2}  | ${false} | ${"a day of the table before the range"}
    ${1146} | ${"M12"}  | ${30} | ${false} | ${"a day of the table after the range"}
  `(
    "does not build $year $code tithi $tithi ($why)",
    ({ year, code, tithi, second }) => {
      expect(() => calendar.epochDayOfTithi(year, code, tithi, second)).toThrow(
        RangeError,
      );
    },
  );

  it("adds and subtracts in the shared order", () => {
    const none = { years: 0, months: 0, weeks: 0, days: 0 };
    // 1145 M07 second 15 plus a month is M08, whose 15 has one day.
    expect(
      computedDateAdd(calendar, 1043, { ...none, months: 1 }, "constrain"),
    ).toBe(1073);
    // A date of 1146 plus a year has no 1147 in the table.
    expect(() =>
      computedDateAdd(calendar, 1479, { ...none, years: 1 }, "constrain"),
    ).toThrow(RangeError);
    // 1145 has no M03 to go back to.
    expect(() =>
      computedDateAdd(calendar, 1269, { ...none, years: -1 }, "constrain"),
    ).toThrow(RangeError);
    expect(computedDateUntil(calendar, 1010, 1419, "year")).toEqual({
      ...none,
      years: 1,
      months: 1,
      days: 19,
    });
  });
});

// A fortnight is 15 lunar days, and the dark one is days 16 to 30 of a month that starts at new moon.
describe("splitTithi and joinTithi", () => {
  it.each`
    tithi | dark     | day
    ${1}  | ${false} | ${1}
    ${15} | ${false} | ${15}
    ${16} | ${true}  | ${1}
    ${30} | ${true}  | ${15}
  `(
    "reads lunar day $tithi as day $day with dark $dark, and back",
    ({ tithi, dark, day }) => {
      expect(splitTithi(tithi)).toEqual({ dark, day });
      expect(joinTithi(dark, day)).toBe(tithi);
    },
  );
});
