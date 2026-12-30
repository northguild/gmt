import { describe, expect, it } from "vitest";
import { buildDateFromTibetanCalendarYear } from "./buildDateFromTibetanCalendarYear";
import { convertDateToTibetanCalendar } from "./convertDateToTibetanCalendar";

describe("buildDateFromTibetanCalendarYear", () => {
  it.each`
    year      | monthCode | day   | repeatedDay  | expected
    ${2025}   | ${"M01"}  | ${1}  | ${undefined} | ${"2025-02-28"}
    ${2025}   | ${"M09"}  | ${30} | ${undefined} | ${"2025-11-19"}
    ${2025}   | ${"M09"}  | ${30} | ${"first"}   | ${"2025-11-19"}
    ${2025}   | ${"M09"}  | ${30} | ${"second"}  | ${"2025-11-20"}
    ${2000}   | ${"M00L"} | ${1}  | ${undefined} | ${"2000-02-06"}
    ${2024}   | ${"M04"}  | ${15} | ${undefined} | ${"2024-05-23"}
    ${1447}   | ${"M01"}  | ${1}  | ${undefined} | ${"1447-01-26"}
    ${2000}   | ${"M00L"} | ${30} | ${"second"}  | ${"2000-03-06"}
    ${2000}   | ${"M01"}  | ${1}  | ${undefined} | ${"2000-03-07"}
    ${1977}   | ${"M01"}  | ${2}  | ${undefined} | ${"1977-02-19"}
    ${1977}   | ${"M01"}  | ${2}  | ${"second"}  | ${"1977-02-20"}
    ${2024}   | ${"M12"}  | ${29} | ${undefined} | ${"2025-02-27"}
    ${275739} | ${"M06"}  | ${6}  | ${undefined} | ${"+275760-09-13"}
  `(
    "builds $year $monthCode $day, repeatedDay $repeatedDay, as '$expected'",
    ({ year, monthCode, day, repeatedDay, expected }) => {
      expect(
        buildDateFromTibetanCalendarYear(year, monthCode, day, { repeatedDay }),
      ).toBe(expected);
    },
  );

  it("reads omitted, empty, undefined and null options as the first day", () => {
    expect(buildDateFromTibetanCalendarYear(2025, "M01", 1)).toBe("2025-02-28");
    expect(buildDateFromTibetanCalendarYear(2025, "M01", 1, undefined)).toBe(
      "2025-02-28",
    );
    expect(buildDateFromTibetanCalendarYear(2025, "M01", 1, {})).toBe(
      "2025-02-28",
    );
    expect(
      buildDateFromTibetanCalendarYear(2025, "M01", 1, { repeatedDay: null }),
    ).toBe("2025-02-28");
  });

  it.each`
    year                       | monthCode | day                         | repeatedDay  | why
    ${2025}                    | ${"M09"}  | ${20}                       | ${undefined} | ${"20 is skipped"}
    ${2025}                    | ${"M09"}  | ${19}                       | ${"second"}  | ${"19 is not repeated"}
    ${2025}                    | ${"M00L"} | ${1}                        | ${undefined} | ${"no such leap month"}
    ${1446}                    | ${"M12"}  | ${1}                        | ${undefined} | ${"the year before the range"}
    ${-1_000_000_000}          | ${"M01"}  | ${1}                        | ${undefined} | ${"a huge negative year"}
    ${275_740}                 | ${"M01"}  | ${1}                        | ${undefined} | ${"past the last date"}
    ${275_739}                 | ${"M12"}  | ${29}                       | ${undefined} | ${"past +275760-09-13 inside the last year"}
    ${1e15}                    | ${"M01"}  | ${1}                        | ${undefined} | ${"a huge year"}
    ${Number.MAX_SAFE_INTEGER} | ${"M01"}  | ${1}                        | ${undefined} | ${"the largest safe integer"}
    ${2025.5}                  | ${"M01"}  | ${2}                        | ${undefined} | ${"fractional year"}
    ${Number.NaN}              | ${"M01"}  | ${2}                        | ${undefined} | ${"NaN year"}
    ${"2025"}                  | ${"M01"}  | ${2}                        | ${undefined} | ${"string year"}
    ${2025}                    | ${"M13"}  | ${2}                        | ${undefined} | ${"M13"}
    ${2025}                    | ${"M00"}  | ${2}                        | ${undefined} | ${"M00"}
    ${2025}                    | ${"M12L"} | ${2}                        | ${undefined} | ${"a leap month past M11L"}
    ${2025}                    | ${"M13L"} | ${2}                        | ${undefined} | ${"M13L"}
    ${2025}                    | ${"m02L"} | ${2}                        | ${undefined} | ${"a lower-case leap code"}
    ${2025}                    | ${"M2L"}  | ${2}                        | ${undefined} | ${"a one-digit leap code"}
    ${2025}                    | ${"m01"}  | ${2}                        | ${undefined} | ${"lowercase"}
    ${2025}                    | ${"M1"}   | ${2}                        | ${undefined} | ${"one digit"}
    ${2025}                    | ${"M01l"} | ${2}                        | ${undefined} | ${"lowercase leap"}
    ${2025}                    | ${""}     | ${2}                        | ${undefined} | ${"empty month code"}
    ${2025}                    | ${1}      | ${2}                        | ${undefined} | ${"month code not a string"}
    ${2025}                    | ${"M01"}  | ${0}                        | ${undefined} | ${"day 0"}
    ${2025}                    | ${"M01"}  | ${31}                       | ${undefined} | ${"day 31"}
    ${2025}                    | ${"M01"}  | ${-1}                       | ${undefined} | ${"negative day"}
    ${2025}                    | ${"M01"}  | ${1.5}                      | ${undefined} | ${"fractional day"}
    ${2025}                    | ${"M01"}  | ${"2"}                      | ${undefined} | ${"string day"}
    ${2025}                    | ${"M01"}  | ${Number.NaN}               | ${undefined} | ${"NaN day"}
    ${2025}                    | ${"M01"}  | ${Number.POSITIVE_INFINITY} | ${undefined} | ${"infinite day"}
    ${2025}                    | ${"M01"}  | ${2}                        | ${"leap"}    | ${"unknown repeatedDay"}
    ${2025}                    | ${"M01"}  | ${2}                        | ${""}        | ${"empty repeatedDay"}
    ${2025}                    | ${"M01"}  | ${2}                        | ${1}         | ${"numeric repeatedDay"}
    ${1977}                    | ${"M01"}  | ${1}                        | ${undefined} | ${"1 is skipped at New Year"}
    ${2024}                    | ${"M12"}  | ${30}                       | ${undefined} | ${"30 is skipped at the end of a month"}
    ${275739}                  | ${"M06"}  | ${7}                        | ${undefined} | ${"the day after the last date"}
  `("returns '' for '$why'", ({ year, monthCode, day, repeatedDay }) => {
    expect(
      buildDateFromTibetanCalendarYear(
        year as never,
        monthCode as never,
        day as never,
        {
          repeatedDay: repeatedDay as never,
        },
      ),
    ).toBe("");
  });

  it("returns '' for options that are null, a string or throw on read", () => {
    const throwing = {
      get repeatedDay(): never {
        throw new Error("boom");
      },
    };
    for (const options of [null, "first", 1, true, throwing]) {
      expect(
        buildDateFromTibetanCalendarYear(2025, "M01", 1, options as never),
      ).toBe("");
    }
  });

  it("returns '' and does not throw for hostile values in each argument", () => {
    const hostile: unknown[] = [
      null,
      undefined,
      {},
      Symbol("x"),
      1n,
      {
        valueOf(): never {
          throw new Error("boom");
        },
      },
    ];
    for (const value of hostile) {
      const v = value as never;
      expect(buildDateFromTibetanCalendarYear(v, "M01", 1)).toBe("");
      expect(buildDateFromTibetanCalendarYear(2025, v, 1)).toBe("");
      expect(buildDateFromTibetanCalendarYear(2025, "M01", v)).toBe("");
    }
  });

  it("finds New Year of every year 2000 to 2090 at the first of M00L 1, M00L 2, M01 1 and M01 2", () => {
    const notNewYear: number[] = [];
    for (let year = 2000; year <= 2090; year++) {
      const first =
        buildDateFromTibetanCalendarYear(year, "M00L", 1) ||
        buildDateFromTibetanCalendarYear(year, "M00L", 2) ||
        buildDateFromTibetanCalendarYear(year, "M01", 1) ||
        buildDateFromTibetanCalendarYear(year, "M01", 2);
      if (convertDateToTibetanCalendar(first)?.dayOfYear !== 1) {
        notNewYear.push(year);
      }
    }

    expect(notNewYear).toEqual([]);
  });

  it("finds New Year 2084 at M00L day 2, because M00L day 1 is skipped", () => {
    expect(buildDateFromTibetanCalendarYear(2084, "M00L", 1)).toBe("");
    expect(
      convertDateToTibetanCalendar(
        buildDateFromTibetanCalendarYear(2084, "M00L", 2),
      )?.dayOfYear,
    ).toBe(1);
  });
});
