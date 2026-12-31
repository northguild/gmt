import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromNepalSambatCalendarYear } from "./buildDateFromNepalSambatCalendarYear";
import { convertDateToNepalSambatCalendar } from "./convertDateToNepalSambatCalendar";

describe("buildDateFromNepalSambatCalendarYear", () => {
  it.each`
    year    | monthCode | fortnight | day   | options                      | iso
    ${1146} | ${"M01"}  | ${"thva"} | ${1}  | ${undefined}                 | ${"2025-10-22"}
    ${1146} | ${"M03"}  | ${"thva"} | ${1}  | ${{ repeatedDay: "second" }} | ${"2025-12-21"}
    ${1146} | ${"M03"}  | ${"thva"} | ${1}  | ${{ repeatedDay: "first" }}  | ${"2025-12-20"}
    ${1146} | ${"M07L"} | ${"thva"} | ${1}  | ${{ repeatedDay: null }}     | ${"2026-05-17"}
    ${1145} | ${"M06"}  | ${"ga"}   | ${1}  | ${{ repeatedDay: "second" }} | ${"2025-04-14"}
    ${1148} | ${"M12"}  | ${"ga"}   | ${15} | ${undefined}                 | ${"2028-10-18"}
  `(
    "builds $year $monthCode $fortnight $day $options as $iso",
    ({ year, monthCode, fortnight, day, options, iso }) => {
      expect(
        buildDateFromNepalSambatCalendarYear(
          year,
          monthCode,
          fortnight,
          day,
          options,
        ),
      ).toBe(iso);
    },
  );

  it.each`
    year      | monthCode | fortnight   | day    | options                      | label
    ${1146}   | ${"M06"}  | ${"thva"}   | ${1}   | ${undefined}                 | ${"a skipped day"}
    ${1147}   | ${"M07L"} | ${"thva"}   | ${1}   | ${undefined}                 | ${"a year without Anala"}
    ${1145}   | ${"M06"}  | ${"ga"}     | ${1}   | ${undefined}                 | ${"a day before the range"}
    ${1145}   | ${"M01"}  | ${"thva"}   | ${1}   | ${undefined}                 | ${"a month before the table"}
    ${1149}   | ${"M01"}  | ${"thva"}   | ${1}   | ${undefined}                 | ${"a year after the range"}
    ${1146}   | ${"M01"}  | ${"thva"}   | ${0}   | ${undefined}                 | ${"day 0"}
    ${1146}   | ${"M01"}  | ${"thva"}   | ${16}  | ${undefined}                 | ${"day 16"}
    ${1146}   | ${"M01"}  | ${"ga"}     | ${30}  | ${undefined}                 | ${"day 30"}
    ${1146}   | ${"M01"}  | ${"thva"}   | ${1.5} | ${undefined}                 | ${"day 1.5"}
    ${1146.5} | ${"M01"}  | ${"thva"}   | ${1}   | ${undefined}                 | ${"year 1146.5"}
    ${1146}   | ${"M01"}  | ${"shukla"} | ${1}   | ${undefined}                 | ${"fortnight shukla"}
    ${1146}   | ${"M01"}  | ${"Thva"}   | ${1}   | ${undefined}                 | ${"fortnight Thva"}
    ${1146}   | ${"M13"}  | ${"thva"}   | ${1}   | ${undefined}                 | ${"month M13"}
    ${1146}   | ${"M00"}  | ${"thva"}   | ${1}   | ${undefined}                 | ${"month M00"}
    ${1146}   | ${"M11L"} | ${"thva"}   | ${1}   | ${undefined}                 | ${"a leap month 1146 lacks"}
    ${1146}   | ${"M12L"} | ${"thva"}   | ${1}   | ${undefined}                 | ${"M12L"}
    ${1146}   | ${"M13L"} | ${"thva"}   | ${1}   | ${undefined}                 | ${"M13L"}
    ${1146}   | ${"m02L"} | ${"thva"}   | ${1}   | ${undefined}                 | ${"a lower-case leap code"}
    ${1146}   | ${"M2L"}  | ${"thva"}   | ${1}   | ${undefined}                 | ${"a one-digit leap code"}
    ${1146}   | ${"M01"}  | ${"thva"}   | ${1}   | ${"second"}                  | ${"options that are a string"}
    ${1146}   | ${"M01"}  | ${"thva"}   | ${1}   | ${{ repeatedDay: "third" }}  | ${"an unknown repeatedDay"}
    ${1146}   | ${"M01"}  | ${"thva"}   | ${1}   | ${{ repeatedDay: "second" }} | ${"a second of a single day"}
  `("returns '' for $label", ({ year, monthCode, fortnight, day, options }) => {
    expect(
      buildDateFromNepalSambatCalendarYear(
        year,
        monthCode,
        fortnight,
        day,
        options as never,
      ),
    ).toBe("");
  });

  it("returns '' for arguments of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      const bad = make() as never;
      const results = [
        buildDateFromNepalSambatCalendarYear(bad, "M01", "thva", 1),
        buildDateFromNepalSambatCalendarYear(1146, bad, "thva", 1),
        buildDateFromNepalSambatCalendarYear(1146, "M01", bad, 1),
        buildDateFromNepalSambatCalendarYear(1146, "M01", "thva", bad),
      ];
      expect(results, kind).toEqual(["", "", "", ""]);
    }
  });

  it("round-trips every day in range", () => {
    const problems: string[] = [];
    const last = epochDayOf(2028, 10, 18);
    for (let day = epochDayOf(2025, 4, 14); day <= last; day++) {
      const iso = isoDateString(day);
      const f = convertDateToNepalSambatCalendar(iso);
      const back =
        f &&
        buildDateFromNepalSambatCalendarYear(
          f.year,
          f.monthCode,
          f.fortnight,
          f.day,
          { repeatedDay: f.repeatedDay },
        );
      if (back !== iso) problems.push(iso);
    }
    expect(problems).toEqual([]);
  });
});
