import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInRevisedJulianCalendar } from "./addDateInRevisedJulianCalendar";

// Expected values are derived by hand from Intl era/monthCode §4.1.18 on the Revised Julian fields.
describe("addDateInRevisedJulianCalendar", () => {
  it.each`
    iso             | units            | expected        | rj
    ${"2800-01-31"} | ${{ months: 1 }} | ${"2800-02-28"} | ${"RJ 2800-01-31 -> 2800-02-28"}
    ${"2900-01-30"} | ${{ months: 1 }} | ${"2900-02-28"} | ${"RJ 2900-01-31 -> 2900-02-29"}
    ${"2900-02-28"} | ${{ years: 1 }}  | ${"2901-02-28"} | ${"RJ 2900-02-29 -> 2901-02-28"}
    ${"2896-02-28"} | ${{ years: 4 }}  | ${"2900-02-28"} | ${"RJ 2896-02-29 -> 2900-02-29"}
    ${"2796-02-29"} | ${{ years: 4 }}  | ${"2800-02-28"} | ${"RJ 2796-02-29 -> 2800-02-28"}
    ${"2024-12-25"} | ${{ weeks: 1 }}  | ${"2025-01-01"} | ${"7 days"}
    ${"2024-12-25"} | ${{ days: 10 }}  | ${"2025-01-04"} | ${"10 days"}
    ${"1600-02-29"} | ${{ days: 1 }}   | ${"1600-03-01"} | ${"RJ 1600-02-28 -> 1600-03-01"}
    ${"2800-02-28"} | ${{ days: 1 }}   | ${"2800-02-29"} | ${"-> RJ 2800-03-01"}
  `("adds $units to $iso as $expected ($rj)", ({ iso, units, expected }) => {
    expect(addDateInRevisedJulianCalendar(iso, units)).toBe(expected);
  });

  it.each`
    iso             | units
    ${"2900-02-28"} | ${{ years: 1 }}
    ${"2796-02-29"} | ${{ years: 4 }}
  `("rejects $units on $iso with overflow reject", ({ iso, units }) => {
    expect(
      addDateInRevisedJulianCalendar(iso, units, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    value              | units
    ${"+275760-09-13"} | ${{ days: 1 }}
    ${"2024-12-25"}    | ${{ months: 1.5 }}
    ${"2024-12-25"}    | ${{ years: 1, months: -1 }}
    ${"2024-12-25"}    | ${{ hours: 1 }}
    ${"2024-02-30"}    | ${{ days: 1 }}
  `("returns '' for $units on $value", ({ value, units }) => {
    expect(addDateInRevisedJulianCalendar(value, units)).toBe("");
  });

  it.each`
    iso                | units           | expected
    ${"+275760-09-12"} | ${{ days: 1 }}  | ${"+275760-09-13"}
    ${"-271821-04-20"} | ${{ days: -1 }} | ${"-271821-04-19"}
  `("reaches the range end: $iso plus $units", ({ iso, units, expected }) => {
    expect(addDateInRevisedJulianCalendar(iso, units)).toBe(expected);
  });

  it("returns '' for overflow balance", () => {
    expect(
      addDateInRevisedJulianCalendar(
        "2024-12-25",
        { days: 1 },
        { overflow: "balance" as never },
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInRevisedJulianCalendar(make() as never, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
