import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromBikramSambatCalendarYear } from "./buildDateFromBikramSambatCalendarYear";
import { convertDateToBikramSambatCalendar } from "./convertDateToBikramSambatCalendar";

describe("buildDateFromBikramSambatCalendarYear", () => {
  it.each`
    year    | monthCode | day   | iso
    ${2000} | ${"M01"}  | ${1}  | ${"1943-04-14"}
    ${2083} | ${"M03"}  | ${32} | ${"2026-07-16"}
    ${2080} | ${"M02"}  | ${32} | ${"2023-06-15"}
    ${2081} | ${"M12"}  | ${31} | ${"2025-04-13"}
    ${2179} | ${"M12"}  | ${30} | ${"2123-04-15"}
  `("builds $year $monthCode $day as $iso", ({ year, monthCode, day, iso }) => {
    expect(buildDateFromBikramSambatCalendarYear(year, monthCode, day)).toBe(
      iso,
    );
  });

  it.each`
    year      | monthCode | day    | label
    ${2083}   | ${"M04"}  | ${32}  | ${"a month of 31 days"}
    ${2082}   | ${"M12"}  | ${31}  | ${"a month of 30 days"}
    ${1999}   | ${"M12"}  | ${30}  | ${"a year before the range"}
    ${2180}   | ${"M01"}  | ${1}   | ${"a year after the range"}
    ${2083}   | ${"M01"}  | ${0}   | ${"day 0"}
    ${2083}   | ${"M01"}  | ${33}  | ${"day 33"}
    ${2083}   | ${"M01"}  | ${1.5} | ${"day 1.5"}
    ${2083}   | ${"M13"}  | ${1}   | ${"month M13"}
    ${2083}   | ${"M01L"} | ${1}   | ${"a leap month"}
    ${2083}   | ${"M01"}  | ${"1"} | ${"a string day"}
    ${"2083"} | ${"M01"}  | ${1}   | ${"a string year"}
  `("returns '' for $label", ({ year, monthCode, day }) => {
    expect(buildDateFromBikramSambatCalendarYear(year, monthCode, day)).toBe(
      "",
    );
  });

  it("returns '' for arguments of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      const bad = make() as never;
      expect(buildDateFromBikramSambatCalendarYear(bad, "M01", 1), kind).toBe(
        "",
      );
      expect(buildDateFromBikramSambatCalendarYear(2083, bad, 1), kind).toBe(
        "",
      );
      expect(
        buildDateFromBikramSambatCalendarYear(2083, "M01", bad),
        kind,
      ).toBe("");
    }
  });

  it("round-trips every day in range", () => {
    const problems: string[] = [];
    const last = epochDayOf(2123, 4, 15);
    for (let day = epochDayOf(1943, 4, 14); day <= last; day++) {
      const iso = isoDateString(day);
      const f = convertDateToBikramSambatCalendar(iso);
      const back =
        f && buildDateFromBikramSambatCalendarYear(f.year, f.monthCode, f.day);
      if (back !== iso) problems.push(iso);
    }
    expect(problems).toEqual([]);
  });
});
