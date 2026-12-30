import { describe, expect, it } from "vitest";
import { bahaiOracleCore } from "../../test/computedCalendar/bahaiCore";
import { bahaiRows } from "../../test/computedCalendar/bahaiRows";
import { bahaiWorldCentreRows } from "../../test/computedCalendar/bahaiWorldCentreRows";
import {
  describeCalendarOracle,
  epochDayOfIso,
} from "../../test/computedCalendar/oracle";
import { isoDateString } from "../epochDay";
import {
  BAHAI_CALENDAR,
  BAHAI_FIRST_EPOCH_DAY,
  BAHAI_LAST_EPOCH_DAY,
  bahaiFieldsAt,
  buildBahaiDateFromYear,
  intercalaryDays,
  nawRuzEpochDay,
  readBahaiDate,
  tehranSunsetUT,
} from "./bahai";
import { addComputedDate, diffComputedDate } from "./dateOps";

describeCalendarOracle("bahai", { ...bahaiOracleCore, rows: bahaiRows });

describe("Baháʼí year starts against the World Centre's table", () => {
  it("has one row for each year from 172 to 221", () => {
    expect(bahaiWorldCentreRows.map((row) => row.year)).toEqual(
      Array.from({ length: 50 }, (_, index) => 172 + index),
    );
  });

  it.each(bahaiWorldCentreRows)(
    "year $year starts on $nawRuz and has $intercalaryDays intercalary days",
    ({ year, nawRuz, intercalaryDays: days }) => {
      expect(isoDateString(nawRuzEpochDay(year))).toBe(nawRuz);
      expect(intercalaryDays(year)).toBe(days);
    },
  );
});

describe("Baháʼí year starts against JPL DE440", () => {
  // The March equinox against a 50 arcminute sunset at Tehran. 249 and 253 start on 19 March.
  it.each`
    year   | expected
    ${222} | ${"2065-03-20"}
    ${249} | ${"2092-03-19"}
    ${253} | ${"2096-03-19"}
    ${282} | ${"2125-03-20"}
    ${315} | ${"2158-03-20"}
    ${344} | ${"2187-03-21"}
    ${348} | ${"2191-03-20"}
    ${361} | ${"2204-03-21"}
    ${362} | ${"2205-03-21"}
  `("year $year starts on $expected", ({ year, expected }) => {
    expect(isoDateString(nawRuzEpochDay(year))).toBe(expected);
  });

  it("has five intercalary days in exactly the 46 years JPL gives 366 days", () => {
    const years = Array.from({ length: 190 }, (_, index) => 172 + index);

    expect(years.filter((year) => intercalaryDays(year) === 5)).toEqual([
      174, 178, 182, 187, 191, 195, 199, 203, 207, 211, 216, 220, 224, 228, 232,
      236, 240, 244, 249, 253, 257, 261, 265, 269, 273, 277, 282, 286, 290, 294,
      298, 302, 306, 310, 315, 319, 323, 327, 331, 335, 339, 343, 348, 352, 356,
      360,
    ]);
    expect(years.filter((year) => intercalaryDays(year) === 4)).toHaveLength(
      144,
    );
  });

  it("gives the same start when a year is read again", () => {
    expect(nawRuzEpochDay(183)).toBe(nawRuzEpochDay(183));
  });

  it.each`
    year
    ${171}
    ${363}
    ${183.5}
    ${Number.NaN}
  `("the start of year $year throws RangeError", ({ year }) => {
    expect(() => nawRuzEpochDay(year)).toThrow(RangeError);
  });
});

describe("Baháʼí range", () => {
  it("runs from the start of 172 to the day before the start of 362", () => {
    expect(BAHAI_FIRST_EPOCH_DAY).toBe(epochDayOfIso("2015-03-21"));
    expect(BAHAI_LAST_EPOCH_DAY).toBe(epochDayOfIso("2205-03-20"));
    expect(BAHAI_FIRST_EPOCH_DAY).toBe(nawRuzEpochDay(172));
    expect(BAHAI_LAST_EPOCH_DAY).toBe(nawRuzEpochDay(362) - 1);
    expect(BAHAI_CALENDAR.firstEpochDay).toBe(BAHAI_FIRST_EPOCH_DAY);
    expect(BAHAI_CALENDAR.lastEpochDay).toBe(BAHAI_LAST_EPOCH_DAY);
  });

  it.each`
    label                  | epochDay
    ${"the day before"}    | ${BAHAI_FIRST_EPOCH_DAY - 1}
    ${"the day after"}     | ${BAHAI_LAST_EPOCH_DAY + 1}
    ${"a day that is NaN"} | ${Number.NaN}
  `("bahaiFieldsAt throws RangeError for $label", ({ epochDay }) => {
    expect(() => bahaiFieldsAt(epochDay)).toThrow(RangeError);
  });
});

describe("Baháʼí fields", () => {
  it.each`
    iso             | year   | month | monthCode | day   | dayOfYear | daysInMonth | daysInYear | inLeapYear
    ${"2015-03-21"} | ${172} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${19}       | ${365}     | ${false}
    ${"2016-02-25"} | ${172} | ${18} | ${"M18"}  | ${19} | ${342}    | ${19}       | ${365}     | ${false}
    ${"2016-02-26"} | ${172} | ${19} | ${"M19"}  | ${1}  | ${343}    | ${4}        | ${365}     | ${false}
    ${"2016-03-01"} | ${172} | ${20} | ${"M20"}  | ${1}  | ${347}    | ${19}       | ${365}     | ${false}
    ${"2018-03-01"} | ${174} | ${19} | ${"M19"}  | ${5}  | ${347}    | ${5}        | ${366}     | ${true}
    ${"2018-03-20"} | ${174} | ${20} | ${"M20"}  | ${19} | ${366}    | ${19}       | ${366}     | ${true}
    ${"2026-12-20"} | ${183} | ${15} | ${"M15"}  | ${9}  | ${275}    | ${19}       | ${365}     | ${false}
    ${"2205-03-20"} | ${361} | ${20} | ${"M20"}  | ${19} | ${365}    | ${19}       | ${365}     | ${false}
  `("reads every field of $iso", ({ iso, ...row }) => {
    const fields = { ...row, monthsInYear: 20 };
    expect(readBahaiDate(iso)).toEqual(fields);
    expect(bahaiFieldsAt(epochDayOfIso(iso))).toEqual(fields);
  });
});

describe("Baháʼí contract members", () => {
  it.each`
    code     | ordinal
    ${"M01"} | ${1}
    ${"M18"} | ${18}
    ${"M19"} | ${19}
    ${"M20"} | ${20}
  `("$code is ordinal month $ordinal", ({ code, ordinal }) => {
    expect(BAHAI_CALENDAR.ordinalOfMonthCode(183, code, "reject")).toBe(
      ordinal,
    );
    expect(BAHAI_CALENDAR.ordinalOfMonthCode(183, code, "constrain")).toBe(
      ordinal,
    );
  });

  it.each`
    code
    ${"M00"}
    ${"M17L"}
    ${"M18L"}
    ${"M19L"}
    ${"M21"}
    ${"m01"}
    ${""}
  `("the month code '$code' throws under either overflow", ({ code }) => {
    expect(() =>
      BAHAI_CALENDAR.ordinalOfMonthCode(183, code, "reject"),
    ).toThrow(RangeError);
    expect(() =>
      BAHAI_CALENDAR.ordinalOfMonthCode(183, code, "constrain"),
    ).toThrow(RangeError);
  });

  // Ayyám-i-Há occurs every year, so it has a plain month code and no code has a leap marker.
  it("gives M19 4 or 5 days and M20 19 days in every year", () => {
    const lengths = new Set<string>();
    for (let year = 172; year <= 361; year++) {
      const days = (code: string): number =>
        BAHAI_CALENDAR.daysInMonth(
          year,
          BAHAI_CALENDAR.ordinalOfMonthCode(year, code, "reject"),
        );
      lengths.add(`${days("M19")}/${days("M20")}`);
    }

    expect([...lengths].sort()).toEqual(["4/19", "5/19"]);
  });

  it("sorts M18, M19 and M20 in that order", () => {
    const keys = ["M18", "M19", "M20"].map(BAHAI_CALENDAR.monthCodeKey);

    expect(keys[0]).toBeLessThan(keys[1]);
    expect(keys[1]).toBeLessThan(keys[2]);
  });

  it.each`
    year   | month | expected
    ${183} | ${1}  | ${19}
    ${183} | ${18} | ${19}
    ${183} | ${19} | ${4}
    ${182} | ${19} | ${5}
    ${183} | ${20} | ${19}
  `(
    "ordinal month $month of $year has $expected days",
    ({ year, month, expected }) => {
      expect(BAHAI_CALENDAR.daysInMonth(year, month)).toBe(expected);
    },
  );

  it.each`
    year
    ${171}
    ${362}
  `("epochDayOf throws RangeError for year $year", ({ year }) => {
    expect(() => BAHAI_CALENDAR.epochDayOf(year, 1, 1)).toThrow(RangeError);
  });

  it.each`
    year   | month  | expectedYear | expectedMonth
    ${183} | ${21}  | ${184}       | ${1}
    ${183} | ${0}   | ${182}       | ${20}
    ${183} | ${-20} | ${181}       | ${20}
    ${183} | ${20}  | ${183}       | ${20}
  `(
    "balanceMonth($year, $month) is ($expectedYear, $expectedMonth)",
    ({ year, month, expectedYear, expectedMonth }) => {
      expect(BAHAI_CALENDAR.balanceMonth(year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );

  it("counts one month from ʿAláʾ to the next Bahá, both directions", () => {
    expect(BAHAI_CALENDAR.monthsBetween(182, 20, 183, 1)).toBe(1);
    expect(BAHAI_CALENDAR.monthsBetween(183, 1, 182, 20)).toBe(-1);
  });
});

describe("the sunset that ends a Baháʼí day", () => {
  it("is 14:45:49 UT at Tehran on 20 March 2026, as JPL DE440 gives it", () => {
    const epochDay = epochDayOfIso("2026-03-20");
    const seconds = (tehranSunsetUT(epochDay) - 2_440_587.5 - epochDay) * 86400;

    expect(Math.abs(seconds - (14 * 3600 + 45 * 60 + 49))).toBeLessThan(2);
  });
});

describe("Baháʼí date helpers", () => {
  it.each`
    value                         | label
    ${"2015-03-20"}               | ${"the day before 172 BE"}
    ${"2205-03-21"}               | ${"the day after 361 BE"}
    ${"1844-03-21"}               | ${"the first day of 1 BE"}
    ${"2024-02-30"}               | ${"a date that does not exist"}
    ${"2026-03-21T10:00"}         | ${"a date with a time"}
    ${"2026-03-21[u-ca=persian]"} | ${"another calendar"}
    ${183}                        | ${"a number"}
  `("readBahaiDate returns null for $label", ({ value }) => {
    expect(readBahaiDate(value)).toBeNull();
  });

  it.each`
    year     | monthCode | day    | expected
    ${174}   | ${"M19"}  | ${5}   | ${"2018-03-01"}
    ${183}   | ${"M02"}  | ${13}  | ${"2026-04-21"}
    ${361}   | ${"M20"}  | ${19}  | ${"2205-03-20"}
    ${172}   | ${"M19"}  | ${5}   | ${""}
    ${171}   | ${"M20"}  | ${19}  | ${""}
    ${362}   | ${"M01"}  | ${1}   | ${""}
    ${183.5} | ${"M01"}  | ${1}   | ${""}
    ${"183"} | ${"M01"}  | ${1}   | ${""}
    ${183}   | ${"M19L"} | ${1}   | ${""}
    ${183}   | ${"M18L"} | ${1}   | ${""}
    ${183}   | ${"M21"}  | ${1}   | ${""}
    ${183}   | ${1}      | ${1}   | ${""}
    ${183}   | ${"M01"}  | ${0}   | ${""}
    ${183}   | ${"M01"}  | ${20}  | ${""}
    ${183}   | ${"M01"}  | ${1.5} | ${""}
  `(
    "builds year $year, month code $monthCode, day $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildBahaiDateFromYear(year, monthCode, day)).toBe(expected);
    },
  );

  it.each`
    label                            | value           | units           | expected
    ${"a day up to the last date"}   | ${"2205-03-19"} | ${{ days: 1 }}  | ${"2205-03-20"}
    ${"a day past the last date"}    | ${"2205-03-20"} | ${{ days: 1 }}  | ${""}
    ${"a day before the first date"} | ${"2015-03-21"} | ${{ days: -1 }} | ${""}
    ${"a year from a fifth day"}     | ${"2018-03-01"} | ${{ years: 1 }} | ${"2019-03-01"}
    ${"a year past the last year"}   | ${"2204-03-21"} | ${{ years: 1 }} | ${""}
  `("adds $label giving '$expected'", ({ value, units, expected }) => {
    // 5 Ayyám-i-Há 174 plus a year is 4 Ayyám-i-Há 175, the last day it has.
    expect(addComputedDate(BAHAI_CALENDAR, value, units, undefined, 1)).toBe(
      expected,
    );
  });

  it.each`
    date1           | date2           | unit        | expected
    ${"2015-03-21"} | ${"2205-03-20"} | ${"years"}  | ${"P189Y19M18D"}
    ${"2026-03-20"} | ${"2026-03-21"} | ${"months"} | ${"P1D"}
    ${"2015-03-21"} | ${"2015-03-21"} | ${"days"}   | ${"PT0S"}
    ${"2015-03-20"} | ${"2015-03-20"} | ${"days"}   | ${""}
    ${"2205-03-21"} | ${"2205-03-21"} | ${"days"}   | ${""}
  `(
    "measures $date1 to $date2 in $unit as '$expected'",
    ({ date1, date2, unit, expected }) => {
      expect(diffComputedDate(BAHAI_CALENDAR, date1, date2, unit)).toBe(
        expected,
      );
    },
  );
});
