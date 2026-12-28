import { describe, expect, it } from "vitest";
import { INVALID_JAVANESE_KURUPS } from "../../../test/computedCalendar/javaneseInputs";
import {
  abogeRows,
  asaponRows,
} from "../../../test/computedCalendar/javaneseRows";
import type { JavaneseKurup } from "../../../types";
import { buildDateFromJavaneseCalendarYear } from "./buildDateFromJavaneseCalendarYear";
import { convertDateToJavaneseCalendar } from "./convertDateToJavaneseCalendar";

/** The function with arguments its types refuse. */
const build = (
  year: unknown,
  monthCode: unknown,
  day: unknown,
  kurup: unknown,
) =>
  buildDateFromJavaneseCalendarYear(
    year as number,
    monthCode as string,
    day as number,
    kurup as JavaneseKurup,
  );

describe("buildDateFromJavaneseCalendarYear", () => {
  it.each`
    year      | monthCode | day   | asapon          | aboge
    ${1867}   | ${"M01"}  | ${1}  | ${"1936-03-24"} | ${"1936-03-25"}
    ${1866}   | ${"M12"}  | ${30} | ${""}           | ${"1936-03-24"}
    ${1747}   | ${"M01"}  | ${1}  | ${""}           | ${"1819-10-20"}
    ${1746}   | ${"M12"}  | ${30} | ${""}           | ${""}
    ${1960}   | ${"M03"}  | ${12} | ${"2026-08-26"} | ${"2026-08-27"}
    ${1959}   | ${"M12"}  | ${30} | ${"2026-06-16"} | ${"2026-06-17"}
    ${1960}   | ${"M12"}  | ${29} | ${"2027-06-05"} | ${"2027-06-06"}
    ${1960}   | ${"M12"}  | ${30} | ${""}           | ${""}
    ${1960}   | ${"M02"}  | ${30} | ${""}           | ${""}
    ${1960}   | ${"M03"}  | ${30} | ${"2026-09-13"} | ${"2026-09-14"}
    ${1986}   | ${"M12"}  | ${29} | ${"2052-08-25"} | ${"2052-08-26"}
    ${1986}   | ${"M12"}  | ${30} | ${""}           | ${"2052-08-27"}
    ${1987}   | ${"M01"}  | ${1}  | ${""}           | ${"2052-08-28"}
    ${284088} | ${"M10"}  | ${3}  | ${""}           | ${"+275760-09-13"}
    ${284088} | ${"M10"}  | ${4}  | ${""}           | ${""}
  `(
    "builds $year $monthCode $day as '$asapon' in asapon and '$aboge' in aboge",
    ({ year, monthCode, day, asapon, aboge }) => {
      expect(build(year, monthCode, day, "asapon")).toBe(asapon);
      expect(build(year, monthCode, day, "aboge")).toBe(aboge);
    },
  );

  it.each`
    year                 | monthCode    | day          | label
    ${1960.5}            | ${"M01"}     | ${1}         | ${"year 1960.5"}
    ${NaN}               | ${"M01"}     | ${1}         | ${"year NaN"}
    ${Infinity}          | ${"M01"}     | ${1}         | ${"year Infinity"}
    ${-Infinity}         | ${"M01"}     | ${1}         | ${"year -Infinity"}
    ${1e300}             | ${"M01"}     | ${1}         | ${"year 1e300"}
    ${Number.MAX_VALUE}  | ${"M12"}     | ${1}         | ${"year MAX_VALUE"}
    ${-Number.MAX_VALUE} | ${"M12"}     | ${1}         | ${"year -MAX_VALUE"}
    ${0}                 | ${"M01"}     | ${1}         | ${"year 0"}
    ${-1}                | ${"M01"}     | ${1}         | ${"year -1"}
    ${"1960"}            | ${"M01"}     | ${1}         | ${'year "1960"'}
    ${null}              | ${"M01"}     | ${1}         | ${"year null"}
    ${undefined}         | ${"M01"}     | ${1}         | ${"year undefined"}
    ${1960}              | ${"M13"}     | ${1}         | ${'month "M13"'}
    ${1960}              | ${"M00"}     | ${1}         | ${'month "M00"'}
    ${1960}              | ${"M05L"}    | ${1}         | ${'month "M05L"'}
    ${1960}              | ${"m01"}     | ${1}         | ${'month "m01"'}
    ${1960}              | ${"M1"}      | ${1}         | ${'month "M1"'}
    ${1960}              | ${"1"}       | ${1}         | ${'month "1"'}
    ${1960}              | ${""}        | ${1}         | ${'month ""'}
    ${1960}              | ${1}         | ${1}         | ${"month 1"}
    ${1960}              | ${null}      | ${1}         | ${"month null"}
    ${1960}              | ${undefined} | ${1}         | ${"month undefined"}
    ${1960}              | ${"M01"}     | ${0}         | ${"day 0"}
    ${1960}              | ${"M01"}     | ${-1}        | ${"day -1"}
    ${1960}              | ${"M01"}     | ${31}        | ${"day 31"}
    ${1960}              | ${"M01"}     | ${1.5}       | ${"day 1.5"}
    ${1960}              | ${"M01"}     | ${NaN}       | ${"day NaN"}
    ${1960}              | ${"M01"}     | ${Infinity}  | ${"day Infinity"}
    ${1960}              | ${"M01"}     | ${"1"}       | ${'day "1"'}
    ${1960}              | ${"M01"}     | ${null}      | ${"day null"}
    ${1960}              | ${"M01"}     | ${undefined} | ${"day undefined"}
  `("returns '' for $label", ({ year, monthCode, day }) => {
    expect(build(year, monthCode, day, "asapon")).toBe("");
    expect(build(year, monthCode, day, "aboge")).toBe("");
  });

  it.each(INVALID_JAVANESE_KURUPS.map(([label, kurup]) => ({ label, kurup })))(
    "returns '' for the kurup $label",
    ({ kurup }) => {
      expect(build(1960, "M01", 1, kurup)).toBe("");
    },
  );

  it.each`
    kurup       | rows
    ${"asapon"} | ${asaponRows}
    ${"aboge"}  | ${abogeRows}
  `(
    "gives each published '$kurup' date back from its converted fields",
    ({ kurup, rows }) => {
      expect(rows.length).toBeGreaterThan(0);
      for (const { iso } of rows as typeof asaponRows) {
        const fields = convertDateToJavaneseCalendar(iso, kurup)!;
        expect(build(fields.year, fields.monthCode, fields.day, kurup)).toBe(
          iso,
        );
      }
    },
  );
});
