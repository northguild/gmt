import { describe, expect, it } from "vitest";
import { epochDayOfIso } from "../../test/computedCalendar/oracle";
import { isoDateString, MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import { NANAKSHAHI_CALENDAR } from "./nanakshahi";

const startOf = (year: number, month: number): string =>
  isoDateString(NANAKSHAHI_CALENDAR.epochDayOf(year, month, 1));

describe("Nanakshahi core", () => {
  it.each`
    month | days
    ${1}  | ${31}
    ${2}  | ${31}
    ${3}  | ${31}
    ${4}  | ${31}
    ${5}  | ${31}
    ${6}  | ${30}
    ${7}  | ${30}
    ${8}  | ${30}
    ${9}  | ${30}
    ${10} | ${30}
    ${11} | ${30}
    ${12} | ${31}
  `("gives month $month of leap year 535 $days days", ({ month, days }) => {
    expect(NANAKSHAHI_CALENDAR.daysInMonth(535, month)).toBe(days);
  });

  it.each`
    year   | days  | gregorian
    ${534} | ${30} | ${2003}
    ${431} | ${30} | ${1900}
    ${531} | ${31} | ${2000}
    ${631} | ${30} | ${2100}
  `(
    "gives Phagun of year $year $days days, ending in $gregorian",
    ({ year, days }) => {
      expect(NANAKSHAHI_CALENDAR.daysInMonth(year, 12)).toBe(days);
    },
  );

  it.each`
    year   | month | start
    ${534} | ${1}  | ${"2002-03-14"}
    ${534} | ${2}  | ${"2002-04-14"}
    ${534} | ${3}  | ${"2002-05-15"}
    ${534} | ${4}  | ${"2002-06-15"}
    ${534} | ${5}  | ${"2002-07-16"}
    ${534} | ${6}  | ${"2002-08-16"}
    ${534} | ${7}  | ${"2002-09-15"}
    ${534} | ${8}  | ${"2002-10-15"}
    ${534} | ${9}  | ${"2002-11-14"}
    ${534} | ${10} | ${"2002-12-14"}
    ${534} | ${11} | ${"2003-01-13"}
    ${534} | ${12} | ${"2003-02-12"}
    ${535} | ${1}  | ${"2003-03-14"}
    ${535} | ${2}  | ${"2003-04-14"}
    ${535} | ${3}  | ${"2003-05-15"}
    ${535} | ${4}  | ${"2003-06-15"}
    ${535} | ${5}  | ${"2003-07-16"}
    ${535} | ${6}  | ${"2003-08-16"}
    ${535} | ${7}  | ${"2003-09-15"}
    ${535} | ${8}  | ${"2003-10-15"}
    ${535} | ${9}  | ${"2003-11-14"}
    ${535} | ${10} | ${"2003-12-14"}
    ${535} | ${11} | ${"2004-01-13"}
    ${535} | ${12} | ${"2004-02-12"}
  `("starts month $month of year $year on $start", ({ year, month, start }) => {
    expect(startOf(year, month)).toBe(start);
  });

  it.each`
    iso             | year
    ${"1468-02-29"} | ${-1}
    ${"2000-02-29"} | ${531}
    ${"2004-02-29"} | ${535}
    ${"2024-02-29"} | ${555}
  `("reads $iso as 18 Phagun $year", ({ iso, year }) => {
    expect(NANAKSHAHI_CALENDAR.fieldsAt(epochDayOfIso(iso))).toEqual({
      year,
      month: 12,
      monthCode: "M12",
      day: 18,
    });
  });

  it.each`
    monthCode | ordinal
    ${"M01"}  | ${1}
    ${"M12"}  | ${12}
  `("reads month code '$monthCode' as $ordinal", ({ monthCode, ordinal }) => {
    expect(
      NANAKSHAHI_CALENDAR.ordinalOfMonthCode(535, monthCode, "reject"),
    ).toBe(ordinal);
  });

  it.each`
    monthCode
    ${"M13"}
    ${"M00"}
    ${"M01L"}
    ${"m01"}
    ${""}
  `("throws RangeError for month code '$monthCode'", ({ monthCode }) => {
    expect(() =>
      NANAKSHAHI_CALENDAR.ordinalOfMonthCode(535, monthCode, "reject"),
    ).toThrow(RangeError);
  });

  it.each`
    epochDay             | label
    ${MIN_EPOCH_DAY - 1} | ${"the day before the range"}
    ${MAX_EPOCH_DAY + 1} | ${"the day after the range"}
    ${Number.NaN}        | ${"NaN"}
  `("throws RangeError reading $label", ({ epochDay }) => {
    expect(() => NANAKSHAHI_CALENDAR.fullFieldsAt(epochDay)).toThrow(
      RangeError,
    );
  });

  it("constrains 31 Phagun of common year 534 to day 30", () => {
    expect(NANAKSHAHI_CALENDAR.regulateDay(534, 12, 31, "constrain")).toBe(30);
  });

  it("rejects 31 Phagun of common year 534", () => {
    expect(() =>
      NANAKSHAHI_CALENDAR.regulateDay(534, 12, 31, "reject"),
    ).toThrow(RangeError);
  });

  it.each`
    year   | month | toYear | toMonth
    ${535} | ${13} | ${536} | ${1}
    ${535} | ${0}  | ${534} | ${12}
  `(
    "balances month $month of year $year to month $toMonth of $toYear",
    ({ year, month, toYear, toMonth }) => {
      expect(NANAKSHAHI_CALENDAR.balanceMonth(year, month)).toEqual({
        year: toYear,
        month: toMonth,
      });
    },
  );
});
