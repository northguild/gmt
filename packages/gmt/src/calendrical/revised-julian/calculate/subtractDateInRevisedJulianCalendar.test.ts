import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInRevisedJulianCalendar } from "./subtractDateInRevisedJulianCalendar";

describe("subtractDateInRevisedJulianCalendar", () => {
  it.each`
    iso             | units            | expected        | rj
    ${"2800-03-30"} | ${{ months: 1 }} | ${"2800-02-28"} | ${"RJ 2800-03-31 -> 2800-02-28"}
    ${"2025-01-01"} | ${{ weeks: 1 }}  | ${"2024-12-25"} | ${"7 days"}
    ${"2800-02-29"} | ${{ days: 1 }}   | ${"2800-02-28"} | ${"RJ 2800-03-01 -> 2800-02-28 ISO"}
    ${"2901-02-28"} | ${{ years: 1 }}  | ${"2900-02-27"} | ${"RJ 2901-02-28 -> 2900-02-28"}
  `(
    "subtracts $units from $iso as $expected ($rj)",
    ({ iso, units, expected }) => {
      expect(subtractDateInRevisedJulianCalendar(iso, units)).toBe(expected);
    },
  );

  it("returns '' before the first date", () => {
    expect(
      subtractDateInRevisedJulianCalendar("-271821-04-19", { days: 1 }),
    ).toBe("");
  });

  it.each`
    units
    ${{ months: 1.5 }}
    ${{ hours: 1 }}
    ${{ years: 1, months: -1 }}
  `("returns '' for $units", ({ units }) => {
    expect(subtractDateInRevisedJulianCalendar("2024-12-25", units)).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInRevisedJulianCalendar(make() as never, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
