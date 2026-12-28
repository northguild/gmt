import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";
import { buildDateFromHinduLunisolarCalendarYear } from "./buildDateFromHinduLunisolarCalendarYear";
import { convertDateToHinduLunisolarCalendar } from "./convertDateToHinduLunisolarCalendar";

const RECKONINGS: HinduLunisolarReckoning[] = [
  "shaka-amanta",
  "vikram-kartikadi",
  "vikram-purnimanta",
];

describe("buildDateFromHinduLunisolarCalendarYear", () => {
  it.each`
    year    | monthCode | fortnight    | day   | reckoning              | expected        | why
    ${1948} | ${"M01"}  | ${"shukla"}  | ${2}  | ${"shaka-amanta"}      | ${"2026-03-20"} | ${"New Year"}
    ${1948} | ${"M01"}  | ${"shukla"}  | ${1}  | ${"shaka-amanta"}      | ${""}           | ${"a skipped tithi"}
    ${2083} | ${"M03"}  | ${"krishna"} | ${1}  | ${"vikram-purnimanta"} | ${"2026-05-02"} | ${"full-moon months"}
    ${1948} | ${"M02"}  | ${"krishna"} | ${1}  | ${"shaka-amanta"}      | ${"2026-05-02"} | ${"new-moon months"}
    ${1948} | ${"M02L"} | ${"shukla"}  | ${1}  | ${"shaka-amanta"}      | ${"2026-05-17"} | ${"an adhika month"}
    ${1947} | ${"M02L"} | ${"shukla"}  | ${1}  | ${"shaka-amanta"}      | ${""}           | ${"no adhika month"}
    ${2083} | ${"M01"}  | ${"krishna"} | ${15} | ${"vikram-purnimanta"} | ${"2027-04-06"} | ${"the last day of the year"}
    ${2082} | ${"M08"}  | ${"shukla"}  | ${1}  | ${"vikram-kartikadi"}  | ${"2025-10-22"} | ${"Kartika New Year"}
    ${1947} | ${"M09"}  | ${"krishna"} | ${15} | ${"shaka-amanta"}      | ${"2025-12-19"} | ${"the first of two days"}
    ${2040} | ${"M08"}  | ${"shukla"}  | ${1}  | ${"vikram-kartikadi"}  | ${"1983-11-05"} | ${"the first whole Kartikadi year"}
    ${2039} | ${"M08"}  | ${"shukla"}  | ${1}  | ${"vikram-kartikadi"}  | ${""}           | ${"1982, before the range"}
    ${1905} | ${"M01"}  | ${"shukla"}  | ${1}  | ${"shaka-amanta"}      | ${"1983-04-14"} | ${"the first date"}
    ${2179} | ${"M12"}  | ${"krishna"} | ${15} | ${"vikram-kartikadi"}  | ${"2123-03-27"} | ${"the last date"}
    ${1904} | ${"M01"}  | ${"shukla"}  | ${1}  | ${"shaka-amanta"}      | ${""}           | ${"before the range"}
    ${2045} | ${"M01"}  | ${"shukla"}  | ${2}  | ${"shaka-amanta"}      | ${""}           | ${"after the range"}
  `(
    "builds $reckoning $year $monthCode $fortnight $day as '$expected' ($why)",
    ({ year, monthCode, fortnight, day, reckoning, expected }) => {
      for (const options of [
        undefined,
        {},
        { repeatedDay: null },
        { repeatedDay: "first" as const },
      ]) {
        expect(
          buildDateFromHinduLunisolarCalendarYear(
            year,
            monthCode,
            fortnight,
            day,
            reckoning,
            options,
          ),
        ).toBe(expected);
      }
    },
  );

  it.each`
    year    | monthCode | fortnight    | day   | expected        | why
    ${1947} | ${"M09"}  | ${"krishna"} | ${15} | ${"2025-12-20"} | ${"the second of two days"}
    ${1948} | ${"M01"}  | ${"shukla"}  | ${2}  | ${""}           | ${"a tithi on one day only"}
  `(
    "builds the second $year $monthCode $fortnight $day as '$expected' ($why)",
    ({ year, monthCode, fortnight, day, expected }) => {
      expect(
        buildDateFromHinduLunisolarCalendarYear(
          year,
          monthCode,
          fortnight,
          day,
          "shaka-amanta",
          { repeatedDay: "second" },
        ),
      ).toBe(expected);
    },
  );

  it.each(RECKONINGS.map((reckoning) => ({ reckoning })))(
    "builds every converted $reckoning date of 1983 to 1984 and 2025 to 2027 back",
    ({ reckoning }) => {
      const problems: string[] = [];
      for (const [first, last] of [
        [epochDayOf(1983, 4, 14), epochDayOf(1984, 12, 31)],
        [epochDayOf(2025, 1, 1), epochDayOf(2027, 12, 31)],
      ] as const) {
        for (let day = first; day <= last; day++) {
          const iso = isoDateString(day);
          const fields = convertDateToHinduLunisolarCalendar(iso, reckoning);
          const back =
            fields === null
              ? null
              : buildDateFromHinduLunisolarCalendarYear(
                  fields.year,
                  fields.monthCode,
                  fields.fortnight,
                  fields.day,
                  reckoning,
                  { repeatedDay: fields.repeatedDay },
                );
          if (back !== iso) problems.push(iso);
        }
      }
      expect(problems).toEqual([]);
    },
  );

  it.each`
    year          | monthCode | fortnight    | day    | label
    ${1948}       | ${"M01"}  | ${"shukla"}  | ${0}   | ${"day 0"}
    ${1948}       | ${"M01"}  | ${"shukla"}  | ${16}  | ${"day 16"}
    ${1948}       | ${"M01"}  | ${"shukla"}  | ${30}  | ${"day 30"}
    ${1948}       | ${"M01"}  | ${"shukla"}  | ${1.5} | ${"a fraction of a day"}
    ${1948}       | ${"M01"}  | ${"shukla"}  | ${"2"} | ${"a day as a string"}
    ${"1948"}     | ${"M01"}  | ${"shukla"}  | ${2}   | ${"a year as a string"}
    ${Number.NaN} | ${"M01"}  | ${"shukla"}  | ${2}   | ${"a NaN year"}
    ${1e9}        | ${"M01"}  | ${"shukla"}  | ${2}   | ${"a year past every table"}
    ${1948.5}     | ${"M01"}  | ${"shukla"}  | ${2}   | ${"a fraction of a year"}
    ${1948}       | ${"M13"}  | ${"shukla"}  | ${2}   | ${"M13"}
    ${1948}       | ${"M00"}  | ${"shukla"}  | ${2}   | ${"M00"}
    ${1948}       | ${"M11L"} | ${"shukla"}  | ${2}   | ${"a leap month past M10L"}
    ${1948}       | ${"M12L"} | ${"shukla"}  | ${2}   | ${"M12L"}
    ${1948}       | ${"m02L"} | ${"shukla"}  | ${2}   | ${"a lower-case leap code"}
    ${1948}       | ${"M2L"}  | ${"shukla"}  | ${2}   | ${"a one-digit leap code"}
    ${1948}       | ${"M1"}   | ${"shukla"}  | ${2}   | ${"M1"}
    ${1948}       | ${"M03l"} | ${"shukla"}  | ${2}   | ${"a lower-case leap marker"}
    ${1948}       | ${1}      | ${"shukla"}  | ${2}   | ${"a month code that is a number"}
    ${1948}       | ${"M01"}  | ${"Shukla"}  | ${2}   | ${"another letter case of shukla"}
    ${1948}       | ${"M01"}  | ${"sudi"}    | ${2}   | ${"another word for the bright half"}
    ${1948}       | ${"M01"}  | ${undefined} | ${2}   | ${"a missing fortnight"}
  `("returns '' for $label", ({ year, monthCode, fortnight, day }) => {
    expect(
      buildDateFromHinduLunisolarCalendarYear(
        year,
        monthCode,
        fortnight,
        day,
        "shaka-amanta",
      ),
    ).toBe("");
  });

  it.each`
    reckoning         | label
    ${undefined}      | ${"a missing reckoning"}
    ${"amanta"}       | ${"an unknown name"}
    ${"Shaka-Amanta"} | ${"another letter case"}
  `("returns '' for $label as the reckoning", ({ reckoning }) => {
    expect(
      buildDateFromHinduLunisolarCalendarYear(
        1948,
        "M01",
        "shukla",
        2,
        reckoning,
      ),
    ).toBe("");
  });

  it.each`
    options                     | label
    ${"first"}                  | ${"a string"}
    ${1}                        | ${"a number"}
    ${{ repeatedDay: "third" }} | ${"an unknown repeatedDay"}
  `("returns '' for $label as options", ({ options }) => {
    expect(
      buildDateFromHinduLunisolarCalendarYear(
        1948,
        "M01",
        "shukla",
        2,
        "shaka-amanta",
        options,
      ),
    ).toBe("");
  });

  it("returns '' for a year that is not a number", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        buildDateFromHinduLunisolarCalendarYear(
          make() as never,
          "M01",
          "shukla",
          2,
          "shaka-amanta",
        ),
        kind,
      ).toBe("");
    }
  });
});
