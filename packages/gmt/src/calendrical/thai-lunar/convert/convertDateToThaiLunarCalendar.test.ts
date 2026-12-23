import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToThaiLunarCalendar } from "./convertDateToThaiLunarCalendar";

describe("convertDateToThaiLunarCalendar", () => {
  it("reads 2026-12-22 with every field", () => {
    expect(convertDateToThaiLunarCalendar("2026-12-22")).toStrictEqual({
      year: 2570,
      month: 1,
      monthCode: "M01",
      day: 13,
      dayOfYear: 13,
      daysInMonth: 29,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
      moonPhase: "waxing",
      fortnightDay: 13,
      buddhistYear: 2569,
    });
  });

  it.each`
    iso             | monthCode | day   | month | dayOfYear | daysInMonth | daysInYear | monthsInYear | inLeapYear | moonPhase   | fortnightDay
    ${"2026-12-22"} | ${"M01"}  | ${13} | ${1}  | ${13}     | ${29}       | ${354}     | ${12}        | ${false}   | ${"waxing"} | ${13}
    ${"2024-05-22"} | ${"M06"}  | ${15} | ${6}  | ${162}    | ${30}       | ${354}     | ${12}        | ${false}   | ${"full"}   | ${15}
    ${"2024-05-23"} | ${"M06"}  | ${16} | ${6}  | ${163}    | ${30}       | ${354}     | ${12}        | ${false}   | ${"waning"} | ${1}
    ${"2026-06-29"} | ${"M07L"} | ${15} | ${8}  | ${221}    | ${30}       | ${384}     | ${13}        | ${true}    | ${"full"}   | ${15}
    ${"2026-07-29"} | ${"M08"}  | ${15} | ${9}  | ${251}    | ${30}       | ${384}     | ${13}        | ${true}    | ${"full"}   | ${15}
    ${"2025-06-25"} | ${"M07"}  | ${30} | ${7}  | ${207}    | ${30}       | ${355}     | ${12}        | ${false}   | ${"new"}    | ${15}
    ${"2025-07-10"} | ${"M08"}  | ${15} | ${8}  | ${222}    | ${30}       | ${355}     | ${12}        | ${false}   | ${"full"}   | ${15}
    ${"2025-10-07"} | ${"M11"}  | ${15} | ${11} | ${311}    | ${29}       | ${355}     | ${12}        | ${false}   | ${"full"}   | ${15}
  `(
    "reads $iso as $monthCode $day, day $dayOfYear of $daysInYear",
    ({ iso, ...fields }) => {
      expect(convertDateToThaiLunarCalendar(iso)).toMatchObject(fields);
    },
  );

  it.each`
    iso             | year    | buddhistYear
    ${"2026-12-22"} | ${2570} | ${2569}
    ${"2024-04-15"} | ${2567} | ${2567}
    ${"2024-04-16"} | ${2567} | ${2567}
    ${"2024-05-22"} | ${2567} | ${2567}
    ${"2024-05-23"} | ${2567} | ${2567}
    ${"2024-12-31"} | ${2568} | ${2567}
    ${"2025-01-01"} | ${2568} | ${2568}
  `(
    "gives $iso the year $year and buddhistYear $buddhistYear",
    ({ iso, year, buddhistYear }) => {
      expect(convertDateToThaiLunarCalendar(iso)).toMatchObject({
        year,
        buddhistYear,
      });
    },
  );

  it.each`
    iso             | monthCode | day
    ${"1994-07-22"} | ${"M08"}  | ${15}
    ${"1997-07-04"} | ${"M07"}  | ${30}
  `(
    "reads $iso as $monthCode $day, in a year started by the published calendar",
    ({ iso, monthCode, day }) => {
      expect(convertDateToThaiLunarCalendar(iso)).toMatchObject({
        monthCode,
        day,
      });
    },
  );

  it("reads the first day, 1991-12-07, as M01 1 of a 354-day year", () => {
    expect(convertDateToThaiLunarCalendar("1991-12-07")).toStrictEqual({
      year: 2535,
      month: 1,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
      daysInMonth: 29,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
      moonPhase: "waxing",
      fortnightDay: 1,
      buddhistYear: 2534,
    });
  });

  it("reads the last day, +275760-09-13, as M08 19, waning 4", () => {
    expect(convertDateToThaiLunarCalendar("+275760-09-13")).toMatchObject({
      year: 276291,
      monthCode: "M08",
      day: 19,
      moonPhase: "waning",
      fortnightDay: 4,
      buddhistYear: 276303,
    });
  });

  it.each`
    value                          | label
    ${"1991-12-06"}                | ${"the day before the first day"}
    ${"-271821-04-19"}             | ${"the first ISO date"}
    ${"+275760-09-14"}             | ${"past the last date"}
    ${"2024-02-30"}                | ${"a date that does not exist"}
    ${""}                          | ${"an empty string"}
    ${"2024-05-22T00:00"}          | ${"a date-time"}
    ${"2024-05-22[u-ca=buddhist]"} | ${"an annotation"}
    ${"2024-05-22[Asia/Bangkok]"}  | ${"a zone"}
    ${null}                        | ${"null"}
    ${undefined}                   | ${"undefined"}
    ${20240522}                    | ${"a number"}
  `("returns null for $label", ({ value }) => {
    expect(convertDateToThaiLunarCalendar(value as never)).toBeNull();
  });

  it("returns null for every value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToThaiLunarCalendar(make() as string), kind).toBeNull();
    }
  });

  it("returns a fresh object on each call", () => {
    const first = convertDateToThaiLunarCalendar("2024-05-22");
    const second = convertDateToThaiLunarCalendar("2024-05-22");
    expect(second).toStrictEqual(first);
    expect(second).not.toBe(first);
  });
});
