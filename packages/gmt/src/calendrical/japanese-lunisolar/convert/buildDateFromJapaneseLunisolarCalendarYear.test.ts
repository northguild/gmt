import { describe, expect, it } from "vitest";
import { japaneseLunisolarOracleCore } from "../../../test/computedCalendar/japaneseLunisolarCore";
import { japaneseLunisolarRows } from "../../../test/computedCalendar/japaneseLunisolarRows";
import { describeCalendarOracle } from "../../../test/computedCalendar/oracle";
import { buildDateFromJapaneseLunisolarCalendarYear } from "./buildDateFromJapaneseLunisolarCalendarYear";

const RESOLUTIONS = ["leap-month-11", "leap-month-7", "leap-month-1"] as const;

for (const resolution of RESOLUTIONS) {
  describeCalendarOracle(`japanese lunisolar build ${resolution}`, {
    ...japaneseLunisolarOracleCore(resolution),
    rows: japaneseLunisolarRows(resolution),
  });
}

describe("buildDateFromJapaneseLunisolarCalendarYear", () => {
  it.each`
    year    | monthCode | day   | eleven          | seven           | one
    ${2033} | ${"M07L"} | ${1}  | ${""}           | ${"2033-08-25"} | ${""}
    ${2033} | ${"M08"}  | ${15} | ${"2033-09-08"} | ${"2033-10-07"} | ${"2033-09-08"}
    ${2033} | ${"M11"}  | ${1}  | ${"2033-11-22"} | ${"2033-12-22"} | ${"2033-11-22"}
    ${2033} | ${"M11L"} | ${1}  | ${"2033-12-22"} | ${""}           | ${""}
    ${2033} | ${"M12"}  | ${1}  | ${"2034-01-20"} | ${"2034-01-20"} | ${"2033-12-22"}
    ${2034} | ${"M01"}  | ${1}  | ${"2034-02-19"} | ${"2034-02-19"} | ${"2034-01-20"}
    ${2034} | ${"M01L"} | ${1}  | ${""}           | ${""}           | ${"2034-02-19"}
    ${2034} | ${"M02"}  | ${1}  | ${"2034-03-20"} | ${"2034-03-20"} | ${"2034-03-20"}
  `(
    "builds $year '$monthCode' $day as '$eleven', '$seven', '$one' under leap months 11, 7, 1",
    ({ year, monthCode, day, eleven, seven, one }) => {
      expect(
        RESOLUTIONS.map((resolution) =>
          buildDateFromJapaneseLunisolarCalendarYear(
            year,
            monthCode,
            day,
            resolution,
          ),
        ),
      ).toEqual([eleven, seven, one]);
    },
  );

  it.each`
    year    | monthCode | day   | expected
    ${1888} | ${"M01"}  | ${1}  | ${"1888-02-12"}
    ${1889} | ${"M12L"} | ${1}  | ${"1890-01-21"}
    ${2025} | ${"M06L"} | ${29} | ${"2025-08-22"}
    ${2025} | ${"M06L"} | ${30} | ${""}
    ${2026} | ${"M08"}  | ${15} | ${"2026-09-25"}
    ${2102} | ${"M12"}  | ${29} | ${"2103-02-06"}
    ${2102} | ${"M12"}  | ${30} | ${""}
  `(
    "builds $year '$monthCode' $day as '$expected' in every resolution",
    ({ year, monthCode, day, expected }) => {
      for (const resolution of RESOLUTIONS) {
        expect(
          buildDateFromJapaneseLunisolarCalendarYear(
            year,
            monthCode,
            day,
            resolution,
          ),
          resolution,
        ).toBe(expected);
      }
    },
  );

  it.each`
    year      | monthCode  | day    | label
    ${1887}   | ${"M01"}   | ${1}   | ${"year 1887"}
    ${2103}   | ${"M01"}   | ${1}   | ${"year 2103"}
    ${2026.5} | ${"M01"}   | ${1}   | ${"year 2026.5"}
    ${"2026"} | ${"M01"}   | ${1}   | ${"year '2026'"}
    ${2026}   | ${"M13"}   | ${1}   | ${"code 'M13'"}
    ${2026}   | ${"M00"}   | ${1}   | ${"code 'M00'"}
    ${2026}   | ${"m01"}   | ${1}   | ${"code 'm01'"}
    ${2026}   | ${"M6"}    | ${1}   | ${"code 'M6'"}
    ${2026}   | ${"6"}     | ${1}   | ${"code '6'"}
    ${2026}   | ${"M06L"}  | ${1}   | ${"code 'M06L' in 2026"}
    ${2026}   | ${["M01"]} | ${1}   | ${"code ['M01']"}
    ${2026}   | ${"M01"}   | ${0}   | ${"day 0"}
    ${2026}   | ${"M01"}   | ${-1}  | ${"day -1"}
    ${2026}   | ${"M01"}   | ${1.5} | ${"day 1.5"}
    ${2026}   | ${"M01"}   | ${NaN} | ${"day NaN"}
    ${2026}   | ${"M01"}   | ${"1"} | ${"day '1'"}
  `("returns '' for $label", ({ year, monthCode, day }) => {
    for (const resolution of RESOLUTIONS) {
      expect(
        buildDateFromJapaneseLunisolarCalendarYear(
          year,
          monthCode,
          day,
          resolution,
        ),
      ).toBe("");
    }
  });

  it.each`
    resolution                     | label
    ${undefined}                   | ${"undefined"}
    ${null}                        | ${"null"}
    ${""}                          | ${"''"}
    ${"11"}                        | ${"'11'"}
    ${"M11L"}                      | ${"'M11L'"}
    ${"constructor"}               | ${"'constructor'"}
    ${new String("leap-month-11")} | ${"new String('leap-month-11')"}
    ${["leap-month-11"]}           | ${"['leap-month-11']"}
  `("returns '' with resolution $label", ({ resolution }) => {
    expect(
      buildDateFromJapaneseLunisolarCalendarYear(2026, "M01", 1, resolution),
    ).toBe("");
  });

  it("returns '' when the resolution is missing", () => {
    const call = buildDateFromJapaneseLunisolarCalendarYear as (
      year: number,
      monthCode: string,
      day: number,
    ) => string;
    expect(call(2026, "M01", 1)).toBe("");
  });
});
