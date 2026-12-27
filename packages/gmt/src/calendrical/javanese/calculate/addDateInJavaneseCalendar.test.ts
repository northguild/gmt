import { describe, expect, it } from "vitest";
import {
  INVALID_JAVANESE_DATES,
  INVALID_JAVANESE_KURUPS,
} from "../../../test/computedCalendar/javaneseInputs";
import type { JavaneseKurup, Overflow } from "../../../types";
import { addDateInJavaneseCalendar } from "./addDateInJavaneseCalendar";

/** The function with arguments its types refuse. */
const add = (
  value: unknown,
  units: unknown,
  kurup: unknown,
  overflow?: unknown,
) =>
  addDateInJavaneseCalendar(
    value as string,
    units as never,
    kurup as JavaneseKurup,
    overflow === undefined ? undefined : { overflow: overflow as Overflow },
  );

describe("addDateInJavaneseCalendar", () => {
  it.each`
    iso                | units                                         | kurup       | expected           | clamps   | why
    ${"2026-06-17"}    | ${{ years: 1 }}                               | ${"asapon"} | ${"2027-06-06"}    | ${false} | ${"1 Sura to 1 Sura"}
    ${"2026-06-17"}    | ${{ months: 12 }}                             | ${"asapon"} | ${"2027-06-06"}    | ${false} | ${"twelve months"}
    ${"2026-06-17"}    | ${{ months: -1 }}                             | ${"asapon"} | ${"2026-05-18"}    | ${false} | ${"1 Besar 1959"}
    ${"2026-06-16"}    | ${{ years: 1 }}                               | ${"asapon"} | ${"2027-06-05"}    | ${true}  | ${"30 to 29 Besar"}
    ${"2026-06-16"}    | ${{ years: 3 }}                               | ${"asapon"} | ${"2029-05-14"}    | ${false} | ${"a long year"}
    ${"2026-06-16"}    | ${{ years: 8 }}                               | ${"asapon"} | ${"2034-03-21"}    | ${false} | ${"one windu"}
    ${"2026-07-16"}    | ${{ months: 1 }}                              | ${"asapon"} | ${"2026-08-14"}    | ${true}  | ${"30 Sura to 29 Sapar"}
    ${"2026-08-26"}    | ${{ months: 1 }}                              | ${"asapon"} | ${"2026-09-25"}    | ${false} | ${"a month"}
    ${"2026-08-26"}    | ${{ years: 1, months: 2, weeks: 1, days: 3 }} | ${"asapon"} | ${"2027-10-23"}    | ${false} | ${"the order of units"}
    ${"2026-08-26"}    | ${{ weeks: 1 }}                               | ${"asapon"} | ${"2026-09-02"}    | ${false} | ${"a week"}
    ${"2026-08-26"}    | ${{ days: 35 }}                               | ${"asapon"} | ${"2026-09-30"}    | ${false} | ${"the same weton"}
    ${"2026-08-26"}    | ${{ days: 0 }}                                | ${"asapon"} | ${"2026-08-26"}    | ${false} | ${"nothing added"}
    ${"2026-06-17"}    | ${{ years: 1 }}                               | ${"aboge"}  | ${"2027-06-06"}    | ${true}  | ${"30 to 29 Besar"}
    ${"2022-05-04"}    | ${{ years: 1 }}                               | ${"aboge"}  | ${"2023-04-23"}    | ${false} | ${"1 Sawal to 1 Sawal"}
    ${"2051-09-06"}    | ${{ years: 1 }}                               | ${"asapon"} | ${"2052-08-25"}    | ${false} | ${"the last day"}
    ${"2052-08-24"}    | ${{ days: 1 }}                                | ${"asapon"} | ${"2052-08-25"}    | ${false} | ${"the last day"}
    ${"2052-08-25"}    | ${{ days: 1 }}                                | ${"asapon"} | ${""}              | ${false} | ${"past the kurup"}
    ${"2051-09-07"}    | ${{ years: 1 }}                               | ${"asapon"} | ${""}              | ${false} | ${"1987"}
    ${"2026-06-16"}    | ${{ years: 100 }}                             | ${"asapon"} | ${""}              | ${false} | ${"Besar of a year past the kurup"}
    ${"2026-06-16"}    | ${{ months: 1200 }}                           | ${"asapon"} | ${""}              | ${false} | ${"the same in months"}
    ${"2052-08-25"}    | ${{ years: -8 }}                              | ${"asapon"} | ${"2044-11-20"}    | ${false} | ${"back a windu"}
    ${"2052-08-26"}    | ${{ days: -1 }}                               | ${"asapon"} | ${""}              | ${false} | ${"the start is outside"}
    ${"1936-03-23"}    | ${{ days: 1 }}                                | ${"asapon"} | ${""}              | ${false} | ${"the start is outside"}
    ${"1936-03-24"}    | ${{ days: -1 }}                               | ${"asapon"} | ${""}              | ${false} | ${"before the kurup"}
    ${"2051-09-08"}    | ${{ years: 1 }}                               | ${"aboge"}  | ${"2052-08-28"}    | ${false} | ${"goes on after 1986"}
    ${"1819-10-20"}    | ${{ days: -1 }}                               | ${"aboge"}  | ${""}              | ${false} | ${"before the kurup"}
    ${"1819-10-19"}    | ${{ days: 1 }}                                | ${"aboge"}  | ${""}              | ${false} | ${"the start is outside"}
    ${"+275760-09-13"} | ${{ days: 1 }}                                | ${"aboge"}  | ${""}              | ${false} | ${"past Temporal's range"}
    ${"2026-06-16"}    | ${{ years: 27 }}                              | ${"asapon"} | ${"2052-08-25"}    | ${true}  | ${"the dropped 30 Besar 1986"}
    ${"2052-07-27"}    | ${{ months: 1 }}                              | ${"asapon"} | ${"2052-08-25"}    | ${true}  | ${"30 Dulkangidah to 29 Besar 1986"}
    ${"1819-10-20"}    | ${{ days: 1 }}                                | ${"aboge"}  | ${"1819-10-21"}    | ${false} | ${"from the first day"}
    ${"+275760-09-12"} | ${{ days: 1 }}                                | ${"aboge"}  | ${"+275760-09-13"} | ${false} | ${"to Temporal's last day"}
  `(
    "adds $units to $iso in '$kurup' as '$expected' ($why)",
    ({ iso, units, kurup, expected, clamps }) => {
      expect(add(iso, units, kurup)).toBe(expected);
      // "reject" refuses a clamped day and changes nothing else.
      expect(add(iso, units, kurup, "reject")).toBe(clamps ? "" : expected);
    },
  );

  it.each(INVALID_JAVANESE_DATES.map(([label, value]) => ({ label, value })))(
    "returns '' for the date $label",
    ({ value }) => {
      expect(add(value, { days: 1 }, "asapon")).toBe("");
      expect(add(value, { days: 1 }, "aboge")).toBe("");
    },
  );

  it.each(INVALID_JAVANESE_KURUPS.map(([label, kurup]) => ({ label, kurup })))(
    "returns '' for the kurup $label",
    ({ kurup }) => {
      expect(add("2026-06-17", { days: 1 }, kurup)).toBe("");
    },
  );

  it.each`
    units                     | label
    ${{}}                     | ${"{}"}
    ${null}                   | ${"null"}
    ${undefined}              | ${"undefined"}
    ${[]}                     | ${"[]"}
    ${{ hours: 1 }}           | ${"{ hours: 1 }"}
    ${{ days: 1.5 }}          | ${"{ days: 1.5 }"}
    ${{ days: NaN }}          | ${"{ days: NaN }"}
    ${{ days: "1" }}          | ${'{ days: "1" }'}
    ${{ days: Infinity }}     | ${"{ days: Infinity }"}
    ${{ years: 1, days: -1 }} | ${"mixed signs"}
  `("returns '' for units $label", ({ units }) => {
    expect(add("2026-06-17", units, "asapon")).toBe("");
  });

  it("returns '' for an unknown overflow", () => {
    expect(add("2026-06-17", { days: 1 }, "asapon", "x")).toBe("");
  });
});
