import { describe, expect, it } from "vitest";
import {
  INVALID_JAVANESE_DATES,
  INVALID_JAVANESE_KURUPS,
} from "../../../test/computedCalendar/javaneseInputs";
import { JAVANESE_CALENDARS } from "../../../internal/computedCalendar/javanese";
import { isoDateString } from "../../../internal/epochDay";
import type { JavaneseKurup } from "../../../types";
import { convertDateToJavaneseCalendar } from "./convertDateToJavaneseCalendar";

/** The function with arguments its types refuse. */
const read = (value: unknown, kurup: unknown) =>
  convertDateToJavaneseCalendar(value as string, kurup as JavaneseKurup);

describe("convertDateToJavaneseCalendar", () => {
  it("reads 2026-06-17 in asapon as 1 Sura 1960", () => {
    expect(read("2026-06-17", "asapon")).toStrictEqual({
      year: 1960,
      month: 1,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
      daysInMonth: 30,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
      yearOfWindu: 6,
    });
  });

  it.each`
    value              | kurup       | year      | monthCode | day   | extra
    ${"1936-03-24"}    | ${"asapon"} | ${1867}   | ${"M01"}  | ${1}  | ${{ yearOfWindu: 1 }}
    ${"2026-06-16"}    | ${"asapon"} | ${1959}   | ${"M12"}  | ${30} | ${{ dayOfYear: 355, daysInYear: 355, inLeapYear: true, yearOfWindu: 5 }}
    ${"2026-08-26"}    | ${"asapon"} | ${1960}   | ${"M03"}  | ${12} | ${{ yearOfWindu: 6 }}
    ${"2026-12-27"}    | ${"asapon"} | ${1960}   | ${"M07"}  | ${17} | ${{ dayOfYear: 194 }}
    ${"2051-09-07"}    | ${"asapon"} | ${1986}   | ${"M01"}  | ${1}  | ${{ daysInYear: 354, yearOfWindu: 8 }}
    ${"2052-08-25"}    | ${"asapon"} | ${1986}   | ${"M12"}  | ${29} | ${{ dayOfYear: 354, daysInMonth: 29, daysInYear: 354, inLeapYear: false }}
    ${"1819-10-20"}    | ${"aboge"}  | ${1747}   | ${"M01"}  | ${1}  | ${{ yearOfWindu: 1 }}
    ${"1936-03-24"}    | ${"aboge"}  | ${1866}   | ${"M12"}  | ${30} | ${{ yearOfWindu: 8, daysInYear: 355 }}
    ${"1936-03-25"}    | ${"aboge"}  | ${1867}   | ${"M01"}  | ${1}  | ${{}}
    ${"2026-06-17"}    | ${"aboge"}  | ${1959}   | ${"M12"}  | ${30} | ${{}}
    ${"2026-06-18"}    | ${"aboge"}  | ${1960}   | ${"M01"}  | ${1}  | ${{}}
    ${"2026-12-27"}    | ${"aboge"}  | ${1960}   | ${"M07"}  | ${16} | ${{}}
    ${"2052-08-27"}    | ${"aboge"}  | ${1986}   | ${"M12"}  | ${30} | ${{ daysInYear: 355 }}
    ${"2052-08-28"}    | ${"aboge"}  | ${1987}   | ${"M01"}  | ${1}  | ${{ yearOfWindu: 1 }}
    ${"+275760-09-13"} | ${"aboge"}  | ${284088} | ${"M10"}  | ${3}  | ${{ dayOfYear: 269, yearOfWindu: 6 }}
  `(
    "reads $value in '$kurup' as $year $monthCode $day",
    ({ value, kurup, year, monthCode, day, extra }) => {
      expect(read(value, kurup)).toMatchObject({
        year,
        monthCode,
        day,
        ...extra,
      });
    },
  );

  it.each`
    value           | kurup
    ${"1936-03-23"} | ${"asapon"}
    ${"2052-08-26"} | ${"asapon"}
    ${"1819-10-19"} | ${"aboge"}
  `("is null for $value, outside '$kurup'", ({ value, kurup }) => {
    expect(read(value, kurup)).toBeNull();
  });

  it.each(
    INVALID_JAVANESE_DATES.flatMap(([label, value]) =>
      ["asapon", "aboge"].map((kurup) => ({ label, value, kurup })),
    ),
  )("is null for the date $label in '$kurup'", ({ value, kurup }) => {
    expect(read(value, kurup)).toBeNull();
  });

  it.each(INVALID_JAVANESE_KURUPS.map(([label, kurup]) => ({ label, kurup })))(
    "is null for the kurup $label",
    ({ kurup }) => {
      expect(read("2026-06-17", kurup)).toBeNull();
    },
  );

  it("gives the previous date of the same count in aboge on every asapon day", () => {
    const { asapon } = JAVANESE_CALENDARS;
    const problems: string[] = [];
    for (let day = asapon.firstEpochDay; day <= asapon.lastEpochDay; day++) {
      const a = asapon.fieldsAt(day);
      const b = JAVANESE_CALENDARS.aboge.fieldsAt(day + 1);
      if (a.year !== b.year || a.monthCode !== b.monthCode || a.day !== b.day) {
        problems.push(isoDateString(day));
      }
    }
    expect(problems).toEqual([]);
  });

  it("returns a fresh object on every call", () => {
    const first = read("2026-06-17", "asapon")!;
    first.day = 99;
    expect(read("2026-06-17", "asapon")?.day).toBe(1);
  });
});
