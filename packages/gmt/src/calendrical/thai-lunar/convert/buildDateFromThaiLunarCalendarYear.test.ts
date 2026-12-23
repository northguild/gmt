import { describe, expect, it } from "vitest";
import { Temporal } from "../../../internal/temporal";
import { buildDateFromThaiLunarCalendarYear } from "./buildDateFromThaiLunarCalendarYear";
import { convertDateToThaiLunarCalendar } from "./convertDateToThaiLunarCalendar";

describe("buildDateFromThaiLunarCalendarYear", () => {
  it.each`
    year      | monthCode | day   | expected
    ${2569}   | ${"M07L"} | ${15} | ${"2026-06-29"}
    ${2569}   | ${"M08"}  | ${15} | ${"2026-07-29"}
    ${2568}   | ${"M07"}  | ${30} | ${"2025-06-25"}
    ${2567}   | ${"M06"}  | ${15} | ${"2024-05-22"}
    ${2570}   | ${"M01"}  | ${1}  | ${"2026-12-10"}
    ${2538}   | ${"M08"}  | ${15} | ${"1995-07-11"}
    ${2540}   | ${"M07"}  | ${30} | ${"1997-07-04"}
    ${2535}   | ${"M01"}  | ${1}  | ${"1991-12-07"}
    ${276291} | ${"M08"}  | ${19} | ${"+275760-09-13"}
  `(
    "builds $year $monthCode $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromThaiLunarCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    year      | monthCode | day    | why
    ${2567}   | ${"M07L"} | ${1}   | ${"no leap month that year"}
    ${2567}   | ${"M07"}  | ${30}  | ${"month 7 has 29 days that year"}
    ${2567}   | ${"M08"}  | ${31}  | ${"day 31"}
    ${2567}   | ${"M08"}  | ${0}   | ${"day 0"}
    ${2567}   | ${"M08"}  | ${1.5} | ${"a fractional day"}
    ${2534}   | ${"M12"}  | ${30}  | ${"the day before the first day"}
    ${276291} | ${"M08"}  | ${20}  | ${"the day after the last day"}
    ${300000} | ${"M01"}  | ${1}   | ${"a year past the upper end"}
    ${0}      | ${"M01"}  | ${1}   | ${"year 0"}
    ${2569}   | ${"M08L"} | ${1}   | ${"only M07L is a leap code"}
    ${2567}   | ${"M13"}  | ${1}   | ${"M13 is never valid"}
    ${2567}   | ${"M00"}  | ${1}   | ${"month 0"}
    ${2567}   | ${"m07"}  | ${1}   | ${"lowercase"}
    ${2567}   | ${"M7"}   | ${1}   | ${"one digit"}
    ${2567}   | ${"8"}    | ${1}   | ${"a bare number as the code"}
  `(
    "returns '' for $year $monthCode $day ($why)",
    ({ year, monthCode, day }) => {
      expect(buildDateFromThaiLunarCalendarYear(year, monthCode, day)).toBe("");
    },
  );

  it.each`
    year          | monthCode | day     | why
    ${"2567"}     | ${"M01"}  | ${1}    | ${"a string year"}
    ${null}       | ${"M01"}  | ${1}    | ${"a null year"}
    ${Number.NaN} | ${"M01"}  | ${1}    | ${"a NaN year"}
    ${Infinity}   | ${"M01"}  | ${1}    | ${"an infinite year"}
    ${{}}         | ${"M01"}  | ${1}    | ${"an object year"}
    ${2567.5}     | ${"M01"}  | ${1}    | ${"a fractional year"}
    ${2567}       | ${8}      | ${1}    | ${"a number month code"}
    ${2567}       | ${null}   | ${1}    | ${"a null month code"}
    ${2567}       | ${"M01"}  | ${"1"}  | ${"a string day"}
    ${2567}       | ${"M01"}  | ${null} | ${"a null day"}
  `("returns '' for $why", ({ year, monthCode, day }) => {
    expect(
      buildDateFromThaiLunarCalendarYear(
        year as never,
        monthCode as never,
        day as never,
      ),
    ).toBe("");
  });

  it("returns '' and does not throw for hostile values", () => {
    const hostile: unknown[] = [
      undefined,
      Symbol("x"),
      {
        get valueOf() {
          throw new Error("boom");
        },
      },
    ];
    for (const value of hostile) {
      expect(
        buildDateFromThaiLunarCalendarYear(
          value as never,
          value as never,
          value as never,
        ),
      ).toBe("");
    }
  });

  it.each`
    year    | days
    ${2567} | ${354}
    ${2568} | ${355}
    ${2569} | ${384}
  `(
    "builds every day of the $days-day year $year back from its fields",
    ({ year, days }) => {
      let date = Temporal.PlainDate.from(
        buildDateFromThaiLunarCalendarYear(year, "M01", 1),
      );
      let count = 0;
      for (; ; date = date.add({ days: 1 })) {
        const iso = date.toString();
        const fields = convertDateToThaiLunarCalendar(iso)!;
        if (fields.year !== year) {
          break;
        }
        expect(
          buildDateFromThaiLunarCalendarYear(
            year,
            fields.monthCode,
            fields.day,
          ),
          iso,
        ).toBe(iso);
        count++;
      }
      expect(count).toBe(days);
    },
  );
});
