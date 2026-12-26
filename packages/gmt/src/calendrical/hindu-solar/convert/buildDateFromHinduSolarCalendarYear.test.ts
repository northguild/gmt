import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import type { HinduSolarRule } from "../../../types/hindu-solar-calendar-date";
import { buildDateFromHinduSolarCalendarYear } from "./buildDateFromHinduSolarCalendarYear";
import { convertDateToHinduSolarCalendar } from "./convertDateToHinduSolarCalendar";

describe("buildDateFromHinduSolarCalendarYear", () => {
  it.each`
    year    | monthCode | day   | rule           | iso
    ${1433} | ${"M01"}  | ${1}  | ${"bengali"}   | ${"2026-04-15"}
    ${1433} | ${"M04"}  | ${32} | ${"bengali"}   | ${"2026-08-17"}
    ${5127} | ${"M01"}  | ${1}  | ${"tamil"}     | ${"2026-04-14"}
    ${5127} | ${"M01"}  | ${1}  | ${"odia"}      | ${"2026-04-14"}
    ${1199} | ${"M09"}  | ${1}  | ${"malayalam"} | ${"2024-04-14"}
  `(
    "builds $year $monthCode $day under rule '$rule' as $iso",
    ({ year, monthCode, day, rule, iso }) => {
      expect(
        buildDateFromHinduSolarCalendarYear(year, monthCode, day, rule),
      ).toBe(iso);
    },
  );

  it.each`
    year    | monthCode | day    | rule           | label
    ${1433} | ${"M05"}  | ${32}  | ${"bengali"}   | ${"a month of 31 days"}
    ${1158} | ${"M12"}  | ${1}   | ${"malayalam"} | ${"1983-07-17, before the range"}
    ${5224} | ${"M01"}  | ${1}   | ${"tamil"}     | ${"a year after the range"}
    ${5127} | ${"M01"}  | ${0}   | ${"tamil"}     | ${"day 0"}
    ${5127} | ${"M01"}  | ${33}  | ${"tamil"}     | ${"day 33"}
    ${5127} | ${"M13"}  | ${1}   | ${"tamil"}     | ${"month M13"}
    ${5127} | ${"M01L"} | ${1}   | ${"tamil"}     | ${"a leap month"}
    ${"1"}  | ${"M01"}  | ${1}   | ${"tamil"}     | ${"a string year"}
    ${5127} | ${"M01"}  | ${"1"} | ${"tamil"}     | ${"a string day"}
    ${5127} | ${"M01"}  | ${1}   | ${undefined}   | ${"a missing rule"}
    ${5127} | ${"M01"}  | ${1}   | ${"toString"}  | ${"an inherited name as rule"}
  `("returns '' for $label", ({ year, monthCode, day, rule }) => {
    expect(
      buildDateFromHinduSolarCalendarYear(year, monthCode, day, rule),
    ).toBe("");
  });

  it("returns '' for arguments of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      const bad = make() as never;
      expect(
        buildDateFromHinduSolarCalendarYear(5127, bad, 1, "tamil"),
        kind,
      ).toBe("");
      expect(
        buildDateFromHinduSolarCalendarYear(5127, "M01", 1, bad),
        kind,
      ).toBe("");
    }
  });

  it.each`
    rule           | first                      | last
    ${"bengali"}   | ${epochDayOf(1983, 4, 15)} | ${epochDayOf(2123, 4, 16)}
    ${"malayalam"} | ${epochDayOf(1983, 8, 17)} | ${epochDayOf(2123, 8, 18)}
    ${"odia"}      | ${epochDayOf(1983, 4, 14)} | ${epochDayOf(2123, 4, 15)}
    ${"tamil"}     | ${epochDayOf(1983, 4, 14)} | ${epochDayOf(2123, 4, 15)}
  `(
    "round-trips every day in range under rule '$rule'",
    ({
      rule,
      first,
      last,
    }: {
      rule: HinduSolarRule;
      first: number;
      last: number;
    }) => {
      const problems: string[] = [];
      for (let day = first; day <= last; day++) {
        const iso = isoDateString(day);
        const f = convertDateToHinduSolarCalendar(iso, rule);
        const back =
          f &&
          buildDateFromHinduSolarCalendarYear(f.year, f.monthCode, f.day, rule);
        if (back !== iso) problems.push(iso);
      }
      expect(problems).toEqual([]);
    },
  );
});
