import { describe, expect, it } from "vitest";
import {
  INVALID_JAVANESE_DATES,
  INVALID_JAVANESE_KURUPS,
} from "../../../test/computedCalendar/javaneseInputs";
import type { DateDurationUnit, JavaneseKurup } from "../../../types";
import { diffDateAsDurationInJavaneseCalendar } from "./diffDateAsDurationInJavaneseCalendar";

/** The function with arguments its types refuse. */
const diff = (a: unknown, b: unknown, unit: unknown, kurup: unknown) =>
  diffDateAsDurationInJavaneseCalendar(
    a as string,
    b as string,
    unit as DateDurationUnit,
    kurup as JavaneseKurup,
  );

describe("diffDateAsDurationInJavaneseCalendar", () => {
  it.each`
    date1           | date2              | unit        | kurup       | expected          | why
    ${"2025-06-27"} | ${"2026-08-26"}    | ${"years"}  | ${"asapon"} | ${"P1Y2M11D"}     | ${"1 Sura 1959 to 12 Mulud 1960"}
    ${"2025-06-27"} | ${"2026-08-26"}    | ${"year"}   | ${"asapon"} | ${"P1Y2M11D"}     | ${"singular"}
    ${"2025-06-27"} | ${"2026-08-26"}    | ${"months"} | ${"asapon"} | ${"P14M11D"}      | ${"months"}
    ${"2025-06-27"} | ${"2026-08-26"}    | ${"weeks"}  | ${"asapon"} | ${"P60W5D"}       | ${"weeks"}
    ${"2025-06-27"} | ${"2026-08-26"}    | ${"days"}   | ${"asapon"} | ${"P425D"}        | ${"days"}
    ${"2025-06-27"} | ${"2026-08-26"}    | ${"years"}  | ${"aboge"}  | ${"P1Y2M11D"}     | ${"start 29 Besar 1958"}
    ${"2026-08-26"} | ${"2025-06-27"}    | ${"years"}  | ${"asapon"} | ${"-P1Y2M11D"}    | ${"backwards"}
    ${"2026-06-16"} | ${"2027-06-05"}    | ${"years"}  | ${"asapon"} | ${"P11M29D"}      | ${"30 Besar has no match in 1960"}
    ${"2027-06-05"} | ${"2026-06-16"}    | ${"years"}  | ${"asapon"} | ${"-P11M29D"}     | ${"backwards"}
    ${"2026-06-16"} | ${"2027-06-06"}    | ${"years"}  | ${"asapon"} | ${"P1Y1D"}        | ${"a day more"}
    ${"2026-06-17"} | ${"2026-06-17"}    | ${"days"}   | ${"asapon"} | ${"PT0S"}         | ${"equal dates"}
    ${"1936-03-24"} | ${"2052-08-25"}    | ${"years"}  | ${"asapon"} | ${"P119Y11M28D"}  | ${"the whole kurup"}
    ${"1936-03-24"} | ${"2052-08-25"}    | ${"days"}   | ${"asapon"} | ${"P42523D"}      | ${"the whole kurup"}
    ${"1936-03-23"} | ${"2026-06-17"}    | ${"days"}   | ${"asapon"} | ${""}             | ${"date1 outside"}
    ${"2026-06-17"} | ${"2052-08-26"}    | ${"days"}   | ${"asapon"} | ${""}             | ${"date2 outside"}
    ${"2022-05-04"} | ${"2023-04-23"}    | ${"months"} | ${"aboge"}  | ${"P12M"}         | ${"1 Sawal to 1 Sawal"}
    ${"2022-05-04"} | ${"2023-04-23"}    | ${"years"}  | ${"aboge"}  | ${"P1Y"}          | ${"1 Sawal to 1 Sawal"}
    ${"1819-10-20"} | ${"1936-03-25"}    | ${"years"}  | ${"aboge"}  | ${"P120Y"}        | ${"no day dropped after 1866"}
    ${"2026-06-16"} | ${"2052-08-25"}    | ${"years"}  | ${"asapon"} | ${"P26Y11M29D"}   | ${"the dropped 30 Besar 1986 is no match"}
    ${"1819-10-20"} | ${"+275760-09-13"} | ${"years"}  | ${"aboge"}  | ${"P282341Y9M2D"} | ${"the whole kurup"}
    ${"1819-10-20"} | ${"+275760-09-13"} | ${"days"}   | ${"aboge"}  | ${"P100054860D"}  | ${"the whole kurup"}
    ${"1819-10-19"} | ${"2026-06-17"}    | ${"days"}   | ${"aboge"}  | ${""}             | ${"date1 outside"}
    ${"2026-06-17"} | ${"1819-10-19"}    | ${"days"}   | ${"aboge"}  | ${""}             | ${"date2 outside"}
  `(
    "counts $date1 to $date2 in $unit of '$kurup' as '$expected' ($why)",
    ({ date1, date2, unit, kurup, expected }) => {
      expect(diff(date1, date2, unit, kurup)).toBe(expected);
    },
  );

  it.each`
    unit         | label
    ${"hours"}   | ${'"hours"'}
    ${"hour"}    | ${'"hour"'}
    ${""}        | ${'""'}
    ${undefined} | ${"undefined"}
    ${null}      | ${"null"}
  `("returns '' for the unit $label", ({ unit }) => {
    expect(diff("2025-06-27", "2026-08-26", unit, "asapon")).toBe("");
  });

  it.each(INVALID_JAVANESE_DATES.map(([label, value]) => ({ label, value })))(
    "returns '' for the date $label in either place",
    ({ value }) => {
      expect(diff(value, "2026-08-26", "days", "asapon")).toBe("");
      expect(diff("2026-08-26", value, "days", "asapon")).toBe("");
    },
  );

  it.each(INVALID_JAVANESE_KURUPS.map(([label, kurup]) => ({ label, kurup })))(
    "returns '' for the kurup $label",
    ({ kurup }) => {
      expect(diff("2025-06-27", "2026-08-26", "days", kurup)).toBe("");
    },
  );
});
