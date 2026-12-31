import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInArmenianCalendar } from "./addDateInArmenianCalendar";
import { subtractDateInArmenianCalendar } from "./subtractDateInArmenianCalendar";

describe("subtractDateInArmenianCalendar", () => {
  it.each`
    iso             | units                               | expected        | armenian
    ${"2027-08-19"} | ${{ months: 1 }}                    | ${"2027-07-20"} | ${"1477 M01 30 -> 1476 M13 5, clamped"}
    ${"2027-07-20"} | ${{ months: 13 }}                   | ${"2026-07-20"} | ${"1476 M13 5 -> 1475 M13 5"}
    ${"2027-07-20"} | ${{ years: 1 }}                     | ${"2026-07-20"} | ${"365 days"}
    ${"2026-12-18"} | ${{ days: 1 }}                      | ${"2026-12-17"} | ${"one day"}
    ${"2026-12-18"} | ${{ days: -1 }}                     | ${"2026-12-19"} | ${"a negative amount adds"}
    ${"2027-07-21"} | ${{ months: 1 }}                    | ${"2027-07-16"} | ${"1477 M01 1 -> 1476 M13 1"}
    ${"2026-12-25"} | ${{ weeks: 1 }}                     | ${"2026-12-18"} | ${"7 days"}
    ${"2026-12-18"} | ${{ years: 1, months: 1, days: 1 }} | ${"2025-11-17"} | ${"1476 M06 1 -> 1475 M04 30"}
  `(
    "subtracts $units from $iso as $expected ($armenian)",
    ({ iso, units, expected }) => {
      expect(subtractDateInArmenianCalendar(iso, units)).toBe(expected);
    },
  );

  it("returns '' when a clamp is needed under reject", () => {
    expect(
      subtractDateInArmenianCalendar(
        "2027-08-19",
        { months: 1 },
        { overflow: "reject" },
      ),
    ).toBe("");
  });

  it.each`
    iso             | units
    ${"2024-02-30"} | ${{ days: 1 }}
    ${"2026-12-18"} | ${{ hours: 1 }}
    ${"2026-12-18"} | ${{ years: 1, days: -1 }}
  `("returns '' for $units on $iso", ({ iso, units }) => {
    expect(subtractDateInArmenianCalendar(iso, units)).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInArmenianCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });

  it("equals add of the negated amounts over 300 seeded cases", () => {
    let state = 99;
    let checked = 0;
    const next = (n: number): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

      return Math.floor((state / 2 ** 32) * n);
    };
    for (let i = 0; i < 300; i++) {
      const iso = `${String(1000 + next(1500)).padStart(4, "0")}-${String(1 + next(12)).padStart(2, "0")}-${String(1 + next(28)).padStart(2, "0")}`;
      const units = { months: next(40), days: next(100) };
      const result = subtractDateInArmenianCalendar(iso, units);
      expect(result).toBe(
        addDateInArmenianCalendar(iso, {
          months: -units.months,
          days: -units.days,
        }),
      );
      if (result !== "") {
        checked++;
      }
    }
    // Both sides giving "" would pass vacuously; every case here is in range.
    expect(checked).toBe(300);
  });
});
