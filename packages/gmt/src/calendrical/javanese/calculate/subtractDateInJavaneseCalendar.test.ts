import { describe, expect, it } from "vitest";
import {
  INVALID_JAVANESE_DATES,
  INVALID_JAVANESE_KURUPS,
} from "../../../test/computedCalendar/javaneseInputs";
import type { JavaneseKurup, Overflow } from "../../../types";
import { subtractDateInJavaneseCalendar } from "./subtractDateInJavaneseCalendar";

/** The function with arguments its types refuse. */
const subtract = (
  value: unknown,
  units: unknown,
  kurup: unknown,
  overflow?: unknown,
) =>
  subtractDateInJavaneseCalendar(
    value as string,
    units as never,
    kurup as JavaneseKurup,
    overflow === undefined ? undefined : { overflow: overflow as Overflow },
  );

describe("subtractDateInJavaneseCalendar", () => {
  it.each`
    iso             | units             | kurup       | expected        | clamps
    ${"2026-06-17"} | ${{ years: 1 }}   | ${"asapon"} | ${"2025-06-27"} | ${false}
    ${"2026-06-16"} | ${{ years: 1 }}   | ${"asapon"} | ${"2025-06-26"} | ${true}
    ${"2026-08-16"} | ${{ months: 1 }}  | ${"asapon"} | ${"2026-07-18"} | ${false}
    ${"2026-10-13"} | ${{ months: 1 }}  | ${"asapon"} | ${"2026-09-14"} | ${false}
    ${"2026-08-26"} | ${{ days: 35 }}   | ${"asapon"} | ${"2026-07-22"} | ${false}
    ${"2026-08-26"} | ${{ days: 0 }}    | ${"asapon"} | ${"2026-08-26"} | ${false}
    ${"1936-03-24"} | ${{ days: 1 }}    | ${"asapon"} | ${""}           | ${false}
    ${"2023-04-23"} | ${{ years: 1 }}   | ${"aboge"}  | ${"2022-05-04"} | ${false}
    ${"2026-06-16"} | ${{ years: -27 }} | ${"asapon"} | ${"2052-08-25"} | ${true}
    ${"2052-08-25"} | ${{ days: -1 }}   | ${"asapon"} | ${""}           | ${false}
    ${"2052-08-26"} | ${{ days: 1 }}    | ${"asapon"} | ${""}           | ${false}
    ${"1819-10-21"} | ${{ days: 1 }}    | ${"aboge"}  | ${"1819-10-20"} | ${false}
    ${"1819-10-20"} | ${{ days: 1 }}    | ${"aboge"}  | ${""}           | ${false}
  `(
    "subtracts $units from $iso in '$kurup' as '$expected'",
    ({ iso, units, kurup, expected, clamps }) => {
      expect(subtract(iso, units, kurup)).toBe(expected);
      expect(subtract(iso, units, kurup, "reject")).toBe(
        clamps ? "" : expected,
      );
    },
  );

  it.each(INVALID_JAVANESE_DATES.map(([label, value]) => ({ label, value })))(
    "returns '' for the date $label",
    ({ value }) => {
      expect(subtract(value, { days: 1 }, "asapon")).toBe("");
      expect(subtract(value, { days: 1 }, "aboge")).toBe("");
    },
  );

  it.each(INVALID_JAVANESE_KURUPS.map(([label, kurup]) => ({ label, kurup })))(
    "returns '' for the kurup $label",
    ({ kurup }) => {
      expect(subtract("2026-06-17", { days: 1 }, kurup)).toBe("");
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
    expect(subtract("2026-06-17", units, "asapon")).toBe("");
  });

  it("returns '' for an unknown overflow", () => {
    expect(subtract("2026-06-17", { days: 1 }, "asapon", "x")).toBe("");
  });
});
