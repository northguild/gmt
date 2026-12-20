import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInArmenianCalendar } from "./addDateInArmenianCalendar";

describe("addDateInArmenianCalendar", () => {
  it.each`
    iso                | units                        | expected           | armenian
    ${"2027-07-15"}    | ${{ months: 1 }}             | ${"2027-07-20"}    | ${"1476 M12 30 -> M13 5, clamped"}
    ${"2027-07-18"}    | ${{ months: 1 }}             | ${"2027-07-23"}    | ${"1476 M13 3 -> 1477 M01 3"}
    ${"2027-07-20"}    | ${{ years: 1 }}              | ${"2028-07-19"}    | ${"1476 M13 5 -> 1477 M13 5"}
    ${"2027-07-20"}    | ${{ months: 8 }}             | ${"2028-02-20"}    | ${"1476 M13 5 -> 1477 M08 5"}
    ${"2027-01-01"}    | ${{ months: 7 }}             | ${"2027-07-20"}    | ${"1476 M06 15 -> M13 5, clamped"}
    ${"2026-12-18"}    | ${{ weeks: 2, days: 1 }}     | ${"2027-01-02"}    | ${"15 days"}
    ${"2026-12-18"}    | ${{ months: 0 }}             | ${"2026-12-18"}    | ${"no change"}
    ${"2027-07-21"}    | ${{ months: -1 }}            | ${"2027-07-16"}    | ${"1477 M01 1 -> 1476 M13 1"}
    ${"2027-07-21"}    | ${{ years: -1, months: -1 }} | ${"2026-07-16"}    | ${"1477 M01 1 -> 1475 M13 1"}
    ${"2026-12-18"}    | ${{ years: 1, months: 1 }}   | ${"2028-01-17"}    | ${"1476 M06 1 -> 1477 M07 1"}
    ${"2026-12-18"}    | ${{ weeks: 1 }}              | ${"2026-12-25"}    | ${"7 days"}
    ${"+275760-09-12"} | ${{ days: 1 }}               | ${"+275760-09-13"} | ${"the last date itself"}
  `(
    "adds $units to $iso as $expected ($armenian)",
    ({ iso, units, expected }) => {
      expect(addDateInArmenianCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units
    ${"2027-07-15"} | ${{ months: 1 }}
    ${"2027-01-01"} | ${{ months: 7 }}
  `("returns '' for $units on $iso under reject", ({ iso, units }) => {
    expect(addDateInArmenianCalendar(iso, units, { overflow: "reject" })).toBe(
      "",
    );
  });

  it("keeps a month step that needs no clamp under reject", () => {
    expect(
      addDateInArmenianCalendar(
        "2027-07-18",
        { months: 1 },
        { overflow: "reject" },
      ),
    ).toBe("2027-07-23");
  });

  it("treats an omitted, empty and explicit constrain option alike", () => {
    const clamped = addDateInArmenianCalendar("2027-07-15", { months: 1 });
    expect(addDateInArmenianCalendar("2027-07-15", { months: 1 }, {})).toBe(
      clamped,
    );
    expect(
      addDateInArmenianCalendar(
        "2027-07-15",
        { months: 1 },
        { overflow: "constrain" },
      ),
    ).toBe(clamped);
  });

  it.each`
    iso                           | units                     | label
    ${"+275760-09-13"}            | ${{ days: 1 }}            | ${"past the last date"}
    ${"2026-12-18"}               | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-18"}               | ${{}}                     | ${"no amounts"}
    ${"2026-12-18"}               | ${{ hours: 1 }}           | ${"a time key"}
    ${"2026-12-18"}               | ${{ month: 1 }}           | ${"a singular key"}
    ${"2026-12-18"}               | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"-271821-04-19"}            | ${{ days: -1 }}           | ${"before the first date"}
    ${"2024-02-30"}               | ${{ days: 1 }}            | ${"a date that does not exist"}
    ${"2024-01-07[u-ca=gregory]"} | ${{ days: 1 }}            | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInArmenianCalendar(iso, units)).toBe("");
  });

  it("returns '' for overflow clamp", () => {
    expect(
      addDateInArmenianCalendar(
        "2026-12-18",
        { months: 1 },
        { overflow: "clamp" as never },
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInArmenianCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });

  it("lands years where 365 times as many days land, over 300 seeded cases", () => {
    let state = 7;
    let checked = 0;
    const next = (n: number): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

      // The low bits of this generator repeat quickly, so the draw uses the high ones.
      return (state >>> 8) % n;
    };
    for (let i = 0; i < 300; i++) {
      const iso = `${String(1000 + next(1500)).padStart(4, "0")}-${String(1 + next(12)).padStart(2, "0")}-${String(1 + next(28)).padStart(2, "0")}`;
      const n = 1 + next(500);
      const byYears = addDateInArmenianCalendar(iso, { years: n });
      expect(byYears).toBe(addDateInArmenianCalendar(iso, { days: 365 * n }));
      if (byYears !== "") {
        checked++;
      }
    }
    // A pair where both sides give "" would pass vacuously; every pair here is in range.
    expect(checked).toBe(300);
  });
});
