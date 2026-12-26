import { describe, expect, it } from "vitest";
import { addDateInHinduLunisolarCalendar } from "./addDateInHinduLunisolarCalendar";
import { subtractDateInHinduLunisolarCalendar } from "./subtractDateInHinduLunisolarCalendar";

describe("subtractDateInHinduLunisolarCalendar", () => {
  it.each`
    value           | units             | expected        | why
    ${"2026-11-10"} | ${{ months: 13 }} | ${"2025-10-22"} | ${"thirteen months"}
    ${"2026-05-02"} | ${{ years: 1 }}   | ${"2025-05-13"} | ${"one year"}
    ${"2026-03-20"} | ${{ days: 1 }}    | ${"2026-03-19"} | ${"one day"}
    ${"1983-04-14"} | ${{ days: 1 }}    | ${""}           | ${"before the first date"}
  `(
    "subtracts $units from $value, giving '$expected' ($why)",
    ({ value, units, expected }) => {
      expect(subtractDateInHinduLunisolarCalendar(value, units)).toBe(expected);
    },
  );

  it.each`
    value           | units                       | negated                      | overflow
    ${"2026-05-17"} | ${{ years: 1 }}             | ${{ years: -1 }}             | ${"constrain"}
    ${"2026-05-17"} | ${{ years: 1 }}             | ${{ years: -1 }}             | ${"reject"}
    ${"2026-06-16"} | ${{ months: 2, weeks: 1 }}  | ${{ months: -2, weeks: -1 }} | ${"constrain"}
    ${"2026-03-20"} | ${{ years: -2, days: -40 }} | ${{ years: 2, days: 40 }}    | ${"reject"}
  `(
    "matches adding the negated $units to $value under $overflow",
    ({ value, units, negated, overflow }) => {
      expect(
        subtractDateInHinduLunisolarCalendar(value, units, { overflow }),
      ).toBe(addDateInHinduLunisolarCalendar(value, negated, { overflow }));
    },
  );

  it.each`
    value           | units                      | options                 | label
    ${"2026-02-30"} | ${{ days: 1 }}             | ${undefined}            | ${"an impossible date"}
    ${"2026-03-20"} | ${null}                    | ${undefined}            | ${"null units"}
    ${"2026-03-20"} | ${{ months: 1, days: -1 }} | ${undefined}            | ${"mixed signs"}
    ${"2026-03-20"} | ${{ days: 1 }}             | ${{ overflow: "wrap" }} | ${"an unknown overflow"}
  `("returns '' for $label", ({ value, units, options }) => {
    expect(subtractDateInHinduLunisolarCalendar(value, units, options)).toBe(
      "",
    );
  });
});
