import { describe, expect, it, vi } from "vitest";
import { NON_STRINGS } from "../../test/nonStrings";
import { epochDayOf, isoDateString } from "../epochDay";
import {
  buildSolarDate,
  readSolarDate,
  solarMonthsCalendar,
} from "./solarMonths";

// A made-up table: two years of 365 and 366 days from 2001-01-01 as year 10, and one month more.
const YEAR_10 = [30, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 31];
const YEAR_11 = [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 31];
const FIRST = epochDayOf(2001, 1, 1);

function startsOf(lengths: number[]): Int32Array {
  const starts = [FIRST];
  for (const length of lengths) starts.push(starts[starts.length - 1] + length);
  return Int32Array.from(starts);
}

const STARTS = startsOf([...YEAR_10, ...YEAR_11, 30]);

function calendarOf(monthStarts = () => STARTS) {
  return solarMonthsCalendar({
    firstEpochDay: FIRST,
    lastEpochDay: FIRST + 730,
    firstYear: 10,
    monthStarts,
  });
}

describe("solarMonthsCalendar", () => {
  it("reads the table on first use, once", () => {
    const monthStarts = vi.fn(() => STARTS);
    const calendar = calendarOf(monthStarts);
    expect(monthStarts).not.toHaveBeenCalled();
    calendar.fieldsAt(FIRST);
    calendar.daysInMonth(11, 3);
    expect(monthStarts).toHaveBeenCalledTimes(1);
  });

  it.each`
    iso             | year  | month | day   | dayOfYear | daysInMonth | daysInYear
    ${"2001-01-01"} | ${10} | ${1}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"2001-01-30"} | ${10} | ${1}  | ${30} | ${30}     | ${30}       | ${365}
    ${"2001-01-31"} | ${10} | ${2}  | ${1}  | ${31}     | ${31}       | ${365}
    ${"2001-12-31"} | ${10} | ${12} | ${31} | ${365}    | ${31}       | ${365}
    ${"2002-01-01"} | ${11} | ${1}  | ${1}  | ${1}      | ${31}       | ${366}
    ${"2003-01-01"} | ${11} | ${12} | ${31} | ${366}    | ${31}       | ${366}
  `(
    "reads $iso as $year-$month-$day",
    ({ iso, year, month, day, dayOfYear, daysInMonth, daysInYear }) => {
      const [y, m, d] = iso.split("-").map(Number);
      expect(calendarOf().fullFieldsAt(epochDayOf(y, m, d))).toEqual({
        year,
        month,
        monthCode: `M${String(month).padStart(2, "0")}`,
        day,
        dayOfYear,
        daysInMonth,
        daysInYear,
        monthsInYear: 12,
        inLeapYear: daysInYear === 366,
      });
    },
  );

  it.each`
    epochDay       | label
    ${FIRST - 1}   | ${"the day before the first"}
    ${FIRST + 731} | ${"the day after the last"}
    ${Number.NaN}  | ${"NaN"}
  `("fullFieldsAt throws RangeError for $label", ({ epochDay }) => {
    expect(() => calendarOf().fullFieldsAt(epochDay)).toThrow(RangeError);
  });

  it.each`
    year  | month
    ${9}  | ${12}
    ${12} | ${2}
  `("has no month $month of year $year", ({ year, month }) => {
    const calendar = calendarOf();
    expect(() => calendar.daysInMonth(year, month)).toThrow(RangeError);
    expect(() => calendar.epochDayOf(year, month, 1)).toThrow(RangeError);
  });

  it("clamps a day past the month's end, or throws on reject", () => {
    const calendar = calendarOf();
    expect(calendar.regulateDay(10, 1, 32, "constrain")).toBe(30);
    expect(() => calendar.regulateDay(10, 1, 31, "reject")).toThrow(RangeError);
  });

  it("maps M01 to 1 and M12 to 12, balances and counts twelve months", () => {
    const calendar = calendarOf();
    expect(calendar.ordinalOfMonthCode(10, "M01", "reject")).toBe(1);
    expect(calendar.ordinalOfMonthCode(10, "M12", "constrain")).toBe(12);
    expect(calendar.balanceMonth(10, 13)).toEqual({ year: 11, month: 1 });
    expect(calendar.balanceMonth(10, 0)).toEqual({ year: 9, month: 12 });
    expect(calendar.monthsBetween(10, 12, 11, 1)).toBe(1);
  });

  it.each`
    code
    ${"M00"}
    ${"M13"}
    ${"M01L"}
    ${"m01"}
    ${"M1"}
  `("ordinalOfMonthCode '$code' throws RangeError", ({ code }) => {
    expect(() =>
      calendarOf().ordinalOfMonthCode(10, code, "constrain"),
    ).toThrow(RangeError);
  });
});

describe("readSolarDate", () => {
  it("reads an ISO date", () => {
    expect(readSolarDate(calendarOf(), "2001-01-31")).toMatchObject({
      year: 10,
      month: 2,
      day: 1,
    });
  });

  it.each`
    value
    ${"2000-12-31"}
    ${"2003-01-02"}
    ${"2001-02-30"}
    ${"2001-01-01T00:00"}
    ${""}
  `("is null for '$value'", ({ value }) => {
    expect(readSolarDate(calendarOf(), value)).toBeNull();
  });

  it("is null with no calendar or a value that is not a string", () => {
    expect(readSolarDate(null, "2001-01-01")).toBeNull();
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(readSolarDate(calendarOf(), make()), kind).toBeNull();
    }
  });
});

describe("buildSolarDate", () => {
  it.each`
    year  | monthCode | day   | iso
    ${10} | ${"M01"}  | ${1}  | ${"2001-01-01"}
    ${10} | ${"M03"}  | ${32} | ${"2001-04-03"}
    ${11} | ${"M12"}  | ${31} | ${"2003-01-01"}
  `("builds $year $monthCode $day as $iso", ({ year, monthCode, day, iso }) => {
    expect(buildSolarDate(calendarOf(), year, monthCode, day)).toBe(iso);
  });

  it.each`
    year    | monthCode | day    | label
    ${9}    | ${"M12"}  | ${1}   | ${"a year before the table"}
    ${12}   | ${"M01"}  | ${1}   | ${"a year after the range"}
    ${1e9}  | ${"M01"}  | ${1}   | ${"a year far past the table"}
    ${10.5} | ${"M01"}  | ${1}   | ${"a fractional year"}
    ${"10"} | ${"M01"}  | ${1}   | ${"a string year"}
    ${10}   | ${"M13"}  | ${1}   | ${"month M13"}
    ${10}   | ${"M01L"} | ${1}   | ${"a leap month"}
    ${10}   | ${1}      | ${1}   | ${"a numeric month"}
    ${10}   | ${"M01"}  | ${0}   | ${"day 0"}
    ${10}   | ${"M01"}  | ${31}  | ${"a day past the month's end"}
    ${10}   | ${"M01"}  | ${1.5} | ${"a fractional day"}
    ${10}   | ${"M01"}  | ${"1"} | ${"a string day"}
  `("is '' for $label", ({ year, monthCode, day }) => {
    expect(buildSolarDate(calendarOf(), year, monthCode, day)).toBe("");
  });

  it("is '' with no calendar", () => {
    expect(buildSolarDate(null, 10, "M01", 1)).toBe("");
  });

  it("round-trips every day of the range", () => {
    const calendar = calendarOf();
    const problems: string[] = [];
    for (let day = FIRST; day <= FIRST + 730; day++) {
      const iso = isoDateString(day);
      const f = calendar.fullFieldsAt(day);
      const back = buildSolarDate(calendar, f.year, f.monthCode, f.day);
      if (back !== iso) problems.push(iso);
    }
    expect(problems).toEqual([]);
  });
});
