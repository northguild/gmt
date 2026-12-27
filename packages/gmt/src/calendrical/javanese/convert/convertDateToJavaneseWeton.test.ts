import { describe, expect, it } from "vitest";
import { INVALID_JAVANESE_DATES } from "../../../test/computedCalendar/javaneseInputs";
import { epochDayOfIso } from "../../../test/computedCalendar/oracle";
import { isoDateString } from "../../../internal/epochDay";
import { convertDateToBalinesePawukon } from "../../balinese-pawukon";
import { convertDateToJavaneseWeton } from "./convertDateToJavaneseWeton";

describe("convertDateToJavaneseWeton", () => {
  it.each`
    value              | dayOfWeek | pasaran | why
    ${"1945-08-17"}    | ${5}      | ${1}    | ${"Friday Legi"}
    ${"1633-07-08"}    | ${5}      | ${1}    | ${"the calendar's first day"}
    ${"1936-03-24"}    | ${2}      | ${3}    | ${"Tuesday Pon, the start of Asapon"}
    ${"1936-03-25"}    | ${3}      | ${4}    | ${"Wednesday Wage"}
    ${"1970-01-01"}    | ${4}      | ${4}    | ${"Thursday Wage"}
    ${"2023-07-20"}    | ${4}      | ${2}    | ${"1 Sura 1957"}
    ${"2026-06-17"}    | ${3}      | ${5}    | ${"1 Sura 1960"}
    ${"2026-08-26"}    | ${3}      | ${5}    | ${"70 days later"}
    ${"2026-10-26"}    | ${1}      | ${1}    | ${"Monday Legi"}
    ${"2026-11-30"}    | ${1}      | ${1}    | ${"35 days later"}
    ${"2026-12-06"}    | ${7}      | ${2}    | ${"Sunday Pahing"}
    ${"2027-01-10"}    | ${7}      | ${2}    | ${"35 days later"}
    ${"2052-08-25"}    | ${7}      | ${1}    | ${"the last day of Asapon"}
    ${"2052-08-26"}    | ${1}      | ${2}    | ${"the next kurup's name"}
    ${"-271821-04-19"} | ${1}      | ${3}    | ${"Temporal's first date"}
    ${"+275760-09-13"} | ${6}      | ${4}    | ${"Temporal's last date"}
  `(
    "reads $value as weekday $dayOfWeek pasaran $pasaran ($why)",
    ({ value, dayOfWeek, pasaran }) => {
      expect(convertDateToJavaneseWeton(value)).toStrictEqual({
        dayOfWeek,
        pasaran,
      });
      expect(convertDateToBalinesePawukon(value)?.pancawara).toBe(pasaran);
    },
  );

  it.each(INVALID_JAVANESE_DATES.map(([label, value]) => ({ label, value })))(
    "is null for the date $label",
    ({ value }) => {
      expect(convertDateToJavaneseWeton(value as string)).toBeNull();
    },
  );

  it("gives all 35 pairs once in 35 days, and the same pair 35 days later", () => {
    const first = epochDayOfIso("2026-10-26");
    const pairs = Array.from({ length: 35 }, (_, i) => {
      const own = convertDateToJavaneseWeton(isoDateString(first + i));
      expect(
        convertDateToJavaneseWeton(isoDateString(first + i + 35)),
      ).toStrictEqual(own);
      return `${own?.dayOfWeek}/${own?.pasaran}`;
    });
    expect(new Set(pairs).size).toBe(35);
  });
});
