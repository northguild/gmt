import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToNanakshahiCalendar } from "./convertDateToNanakshahiCalendar";

describe("convertDateToNanakshahiCalendar", () => {
  it.each`
    iso                | year       | monthCode | day   | dayOfYear | daysInMonth | daysInYear | covers
    ${"1999-03-13"}    | ${530}     | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}     | ${"the day before the first published year"}
    ${"1999-03-14"}    | ${531}     | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${366}     | ${"the first published year"}
    ${"2000-02-29"}    | ${531}     | ${"M12"}  | ${18} | ${353}    | ${31}       | ${366}     | ${"the leap day of a century leap year"}
    ${"2000-03-13"}    | ${531}     | ${"M12"}  | ${31} | ${366}    | ${31}       | ${366}     | ${"31 Phagun"}
    ${"2003-03-13"}    | ${534}     | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}     | ${"the end of a common year"}
    ${"2003-04-14"}    | ${535}     | ${"M02"}  | ${1}  | ${32}     | ${31}       | ${366}     | ${"1 Vaisakh 535"}
    ${"2004-02-28"}    | ${535}     | ${"M12"}  | ${17} | ${352}    | ${31}       | ${366}     | ${"the day before the leap day"}
    ${"2004-02-29"}    | ${535}     | ${"M12"}  | ${18} | ${353}    | ${31}       | ${366}     | ${"the leap day"}
    ${"2004-03-01"}    | ${535}     | ${"M12"}  | ${19} | ${354}    | ${31}       | ${366}     | ${"the day after the leap day"}
    ${"2004-03-13"}    | ${535}     | ${"M12"}  | ${31} | ${366}    | ${31}       | ${366}     | ${"the last day of a leap year"}
    ${"2004-03-14"}    | ${536}     | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${365}     | ${"the next year"}
    ${"2015-03-12"}    | ${546}     | ${"M12"}  | ${29} | ${364}    | ${30}       | ${365}     | ${"29 Phagun of a common year"}
    ${"2015-03-14"}    | ${547}     | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${366}     | ${"1 Chet of a leap year"}
    ${"2016-03-11"}    | ${547}     | ${"M12"}  | ${29} | ${364}    | ${31}       | ${366}     | ${"29 Phagun of a leap year"}
    ${"1900-03-01"}    | ${431}     | ${"M12"}  | ${18} | ${353}    | ${30}       | ${365}     | ${"a century year that is not leap"}
    ${"2100-03-13"}    | ${631}     | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}     | ${"the next century year that is not leap"}
    ${"2026-12-26"}    | ${558}     | ${"M10"}  | ${13} | ${288}    | ${30}       | ${365}     | ${"the documented example"}
    ${"1469-03-14"}    | ${1}       | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${365}     | ${"year 1"}
    ${"1469-03-13"}    | ${0}       | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}     | ${"year 0"}
    ${"1468-02-29"}    | ${-1}      | ${"M12"}  | ${18} | ${353}    | ${31}       | ${366}     | ${"a negative leap year"}
    ${"0001-01-01"}    | ${-1468}   | ${"M10"}  | ${19} | ${294}    | ${30}       | ${365}     | ${"ISO year 1"}
    ${"-271821-04-19"} | ${-273289} | ${"M02"}  | ${6}  | ${37}     | ${31}       | ${366}     | ${"the first date of the range"}
    ${"+275760-09-13"} | ${274292}  | ${"M06"}  | ${29} | ${184}    | ${30}       | ${365}     | ${"the last date of the range"}
  `(
    "reads $iso as $year $monthCode $day, $covers",
    ({ iso, year, monthCode, day, dayOfYear, daysInMonth, daysInYear }) => {
      expect(convertDateToNanakshahiCalendar(iso)).toEqual({
        year,
        month: Number(monthCode.slice(1)),
        monthCode,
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
    value
    ${""}
    ${"2024-02-30"}
    ${"2023-02-29"}
    ${"2026-12-26T00:00"}
    ${"2026-12-26[u-ca=gregory]"}
    ${"2026-12-26Z"}
    ${"-271821-04-18"}
    ${"+275760-09-14"}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToNanakshahiCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToNanakshahiCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns an equal but fresh object each call", () => {
    const first = convertDateToNanakshahiCalendar("2026-12-26");
    const second = convertDateToNanakshahiCalendar("2026-12-26");

    expect(first).toEqual(second);
    expect(first).not.toBe(second);
  });
});
