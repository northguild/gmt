import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToKhmerLunarCalendar } from "./convertDateToKhmerLunarCalendar";

describe("convertDateToKhmerLunarCalendar", () => {
  it("reads 2026-12-22 with every field", () => {
    expect(convertDateToKhmerLunarCalendar("2026-12-22")).toStrictEqual({
      year: 2571,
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
      buddhistYear: 2570,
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
      expect(convertDateToKhmerLunarCalendar(iso)).toMatchObject(fields);
    },
  );

  it.each`
    iso             | year    | buddhistYear
    ${"2026-12-22"} | ${2571} | ${2570}
    ${"2024-04-15"} | ${2568} | ${2567}
    ${"2024-04-16"} | ${2568} | ${2567}
    ${"2024-05-22"} | ${2568} | ${2567}
    ${"2024-05-23"} | ${2568} | ${2568}
    ${"2024-12-31"} | ${2569} | ${2568}
    ${"2025-01-01"} | ${2569} | ${2568}
    ${"2026-06-29"} | ${2570} | ${2570}
  `(
    "gives $iso the year $year and buddhistYear $buddhistYear",
    ({ iso, year, buddhistYear }) => {
      expect(convertDateToKhmerLunarCalendar(iso)).toMatchObject({
        year,
        buddhistYear,
      });
    },
  );

  it.each`
    iso             | monthCode | day
    ${"1994-07-22"} | ${"M08"}  | ${14}
    ${"1997-07-04"} | ${"M07"}  | ${29}
  `(
    "reads $iso as $monthCode $day, by the general rule",
    ({ iso, monthCode, day }) => {
      expect(convertDateToKhmerLunarCalendar(iso)).toMatchObject({
        monthCode,
        day,
      });
    },
  );

  it("reads the first day, 1912-12-10, as M01 1 of a 354-day year", () => {
    expect(convertDateToKhmerLunarCalendar("1912-12-10")).toStrictEqual({
      year: 2457,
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
      buddhistYear: 2456,
    });
  });

  it("reads the last day, +275760-09-13, as M08 19, waning 4", () => {
    expect(convertDateToKhmerLunarCalendar("+275760-09-13")).toMatchObject({
      year: 276292,
      monthCode: "M08",
      day: 19,
      moonPhase: "waning",
      fortnightDay: 4,
      buddhistYear: 276292,
    });
  });

  it.each`
    value                          | label
    ${"1912-12-09"}                | ${"the day before the first day"}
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
    expect(convertDateToKhmerLunarCalendar(value as never)).toBeNull();
  });

  it("returns null for every value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToKhmerLunarCalendar(make() as string),
        kind,
      ).toBeNull();
    }
  });

  it("returns a fresh object on each call", () => {
    const first = convertDateToKhmerLunarCalendar("2024-05-22");
    const second = convertDateToKhmerLunarCalendar("2024-05-22");
    expect(second).toStrictEqual(first);
    expect(second).not.toBe(first);
  });
});
