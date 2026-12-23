import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInTibetanCalendar } from "./subtractDateInTibetanCalendar";

describe("subtractDateInTibetanCalendar", () => {
  it.each`
    iso                | units            | expected           | rejected           | why
    ${"2025-11-20"}    | ${{ months: 1 }} | ${"2025-10-21"}    | ${""}              | ${"M08 has one 30"}
    ${"2026-02-18"}    | ${{ years: 1 }}  | ${"2025-02-28"}    | ${"2025-02-28"}    | ${"2026 M01 1 to 2025 M01 1"}
    ${"2024-08-05"}    | ${{ months: 1 }} | ${"2024-07-06"}    | ${"2024-07-06"}    | ${"M06 1 back to M06L 1"}
    ${"2024-02-10"}    | ${{ days: 0 }}   | ${"2024-02-10"}    | ${"2024-02-10"}    | ${"no change"}
    ${"2001-02-24"}    | ${{ years: 1 }}  | ${"2000-03-07"}    | ${"2000-03-07"}    | ${"M01, not the M01L that opens 2000"}
    ${"2000-03-07"}    | ${{ months: 1 }} | ${"2000-02-06"}    | ${"2000-02-06"}    | ${"back into the leap month that opens 2000"}
    ${"1447-02-25"}    | ${{ months: 1 }} | ${"1447-01-26"}    | ${"1447-01-26"}    | ${"onto the first date"}
    ${"+275760-09-13"} | ${{ months: 1 }} | ${"+275760-08-15"} | ${"+275760-08-15"} | ${"from the last date"}
  `(
    "subtracts $units from $iso as $expected ($why)",
    ({ iso, units, expected, rejected }) => {
      expect(subtractDateInTibetanCalendar(iso, units)).toBe(expected);
      expect(subtractDateInTibetanCalendar(iso, units, {})).toBe(expected);
      expect(
        subtractDateInTibetanCalendar(iso, units, { overflow: "constrain" }),
      ).toBe(expected);
      expect(
        subtractDateInTibetanCalendar(iso, units, { overflow: "reject" }),
      ).toBe(rejected);
    },
  );

  it.each`
    iso                           | units                        | label
    ${"1447-01-26"}               | ${{ days: 1 }}               | ${"the day before the first date"}
    ${"1447-01-26"}               | ${{ months: 1 }}             | ${"a month before the first date"}
    ${"1447-01-25"}               | ${{ days: -1 }}              | ${"a start before the first date"}
    ${"+275760-09-13"}            | ${{ days: -1 }}              | ${"past the last date"}
    ${"2025-03-01"}               | ${{ years: -1000000 }}       | ${"a million years"}
    ${"2025-03-01"}               | ${{ years: 1000000 }}        | ${"a million years the other way"}
    ${"2025-03-01"}               | ${{ years: 4_294_967_295 }}  | ${"the largest year count"}
    ${"2025-03-01"}               | ${{ months: 4_294_967_295 }} | ${"the largest month count"}
    ${"2025-03-01"}               | ${{ weeks: 4_294_967_295 }}  | ${"the largest week count"}
    ${"2025-03-01"}               | ${{ days: 1e21 }}            | ${"an amount of 1e21"}
    ${"2025-03-01"}               | ${{}}                        | ${"no amounts"}
    ${"2025-03-01"}               | ${{ years: 1, days: -1 }}    | ${"mixed signs"}
    ${"2025-03-01"}               | ${{ hours: 1 }}              | ${"a time key"}
    ${"2025-03-01"}               | ${{ month: 1 }}              | ${"a singular key"}
    ${"2025-03-01"}               | ${{ months: 1.5 }}           | ${"a fractional amount"}
    ${"2025-03-01"}               | ${{ months: Number.NaN }}    | ${"NaN"}
    ${"2025-03-01"}               | ${{ months: Infinity }}      | ${"Infinity"}
    ${"2025-03-01"}               | ${{ months: "1" }}           | ${"a string amount"}
    ${"2024-02-30"}               | ${{ days: 1 }}               | ${"a date that does not exist"}
    ${"2024-01-07T00:00"}         | ${{ days: 1 }}               | ${"a date-time"}
    ${"2025-03-01[u-ca=iso8601]"} | ${{ days: 1 }}               | ${"an annotation"}
    ${"2025-03-01"}               | ${null}                      | ${"null units"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInTibetanCalendar(iso, units as never)).toBe("");
  });

  it("returns '' for overflow x and for null options", () => {
    expect(
      subtractDateInTibetanCalendar(
        "2025-03-01",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
    expect(
      subtractDateInTibetanCalendar("2025-03-01", { months: 1 }, null as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInTibetanCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
