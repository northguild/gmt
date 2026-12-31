import { describe, expect, it } from "vitest";
import { addDate } from "../../../plain/calculate/addDate";
import { buildDateFromBahaiCalendarYear } from "./buildDateFromBahaiCalendarYear";
import { convertDateToBahaiCalendar } from "./convertDateToBahaiCalendar";

describe("buildDateFromBahaiCalendarYear", () => {
  it.each`
    year   | monthCode | day   | expected
    ${183} | ${"M01"}  | ${1}  | ${"2026-03-21"}
    ${183} | ${"M15"}  | ${9}  | ${"2026-12-20"}
    ${172} | ${"M19"}  | ${4}  | ${"2016-02-29"}
    ${174} | ${"M19"}  | ${5}  | ${"2018-03-01"}
    ${172} | ${"M20"}  | ${19} | ${"2016-03-19"}
    ${361} | ${"M20"}  | ${19} | ${"2205-03-20"}
  `(
    "builds $year $monthCode $day as $expected",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromBahaiCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    monthCode | day   | expected        | holyDay
    ${"M02"}  | ${13} | ${"2015-04-21"} | ${"13 Jalál"}
    ${"M03"}  | ${5}  | ${"2015-05-02"} | ${"5 Jamál"}
    ${"M04"}  | ${8}  | ${"2015-05-24"} | ${"8 ʿAẓamat"}
    ${"M04"}  | ${13} | ${"2015-05-29"} | ${"13 ʿAẓamat"}
    ${"M06"}  | ${17} | ${"2015-07-10"} | ${"17 Raḥmat"}
    ${"M14"}  | ${4}  | ${"2015-11-26"} | ${"4 Qawl"}
    ${"M14"}  | ${6}  | ${"2015-11-28"} | ${"6 Qawl"}
  `("puts $holyDay of 172 BE on $expected", ({ monthCode, day, expected }) => {
    expect(buildDateFromBahaiCalendarYear(172, monthCode, day)).toBe(expected);
  });

  it("puts the first day of Riḍván 183 BE on 2026-04-21", () => {
    expect(buildDateFromBahaiCalendarYear(183, "M02", 13)).toBe("2026-04-21");
  });

  it.each`
    year     | monthCode | day    | why
    ${171}   | ${"M01"}  | ${1}   | ${"the year before 172 BE"}
    ${362}   | ${"M01"}  | ${1}   | ${"the year after 361 BE"}
    ${0}     | ${"M01"}  | ${1}   | ${"year 0"}
    ${183.5} | ${"M01"}  | ${1}   | ${"a fractional year"}
    ${"183"} | ${"M01"}  | ${1}   | ${"a string year"}
    ${183}   | ${"M00"}  | ${1}   | ${"month 0"}
    ${183}   | ${"M17L"} | ${1}   | ${"no month has a leap form"}
    ${183}   | ${"M18L"} | ${1}   | ${"Ayyám-i-Há is M19, not a leap month"}
    ${183}   | ${"M19L"} | ${1}   | ${"M19L"}
    ${183}   | ${"M21"}  | ${1}   | ${"no month code 21"}
    ${183}   | ${""}     | ${1}   | ${"an empty month code"}
    ${183}   | ${"m01"}  | ${1}   | ${"lowercase"}
    ${183}   | ${"M1"}   | ${1}   | ${"one digit"}
    ${183}   | ${1}      | ${1}   | ${"a month code that is not a string"}
    ${183}   | ${"M01"}  | ${0}   | ${"day 0"}
    ${183}   | ${"M01"}  | ${20}  | ${"a month has 19 days"}
    ${183}   | ${"M20"}  | ${20}  | ${"M20 has 19 days"}
    ${183}   | ${"M01"}  | ${1.5} | ${"a fractional day"}
    ${172}   | ${"M19"}  | ${5}   | ${"4-day Ayyám-i-Há"}
    ${183}   | ${"M19"}  | ${6}   | ${"Ayyám-i-Há has at most 5 days"}
  `("returns '' for $why", ({ year, monthCode, day }) => {
    expect(
      buildDateFromBahaiCalendarYear(
        year as never,
        monthCode as never,
        day as never,
      ),
    ).toBe("");
  });

  it("round-trips every day of 183 BE through the read function", () => {
    let checked = 0;
    for (let offset = 0; offset < 365; offset++) {
      const iso = addDate("2026-03-21", { days: offset });
      const f = convertDateToBahaiCalendar(iso);
      expect(f).not.toBeNull();
      expect(f!.year).toBe(183);
      expect(
        buildDateFromBahaiCalendarYear(f!.year, f!.monthCode, f!.day),
      ).toBe(iso);
      checked++;
    }
    expect(checked).toBe(365);
  });
});
