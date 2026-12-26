import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { diffDateAsDurationInHinduSolarCalendar } from "./diffDateAsDurationInHinduSolarCalendar";

describe("diffDateAsDurationInHinduSolarCalendar", () => {
  // Backwards from day 31 of the fifth month, day 31 of the fourth is past day 32 of it, so
  // NonISODateUntil counts no whole month. From day 1 to day 1 is one.
  it.each`
    date1           | date2           | unit        | rule         | expected
    ${"2025-04-14"} | ${"2026-04-14"} | ${"years"}  | ${"tamil"}   | ${"P1Y"}
    ${"2025-04-14"} | ${"2026-04-14"} | ${"year"}   | ${"tamil"}   | ${"P1Y"}
    ${"2025-04-14"} | ${"2026-04-14"} | ${"months"} | ${"tamil"}   | ${"P12M"}
    ${"2026-08-17"} | ${"2026-09-17"} | ${"months"} | ${"bengali"} | ${"P31D"}
    ${"2026-09-17"} | ${"2026-08-17"} | ${"months"} | ${"bengali"} | ${"-P31D"}
    ${"2026-09-18"} | ${"2026-08-18"} | ${"months"} | ${"bengali"} | ${"-P1M"}
    ${"2026-04-14"} | ${"2026-04-22"} | ${"weeks"}  | ${"tamil"}   | ${"P1W1D"}
    ${"2025-04-14"} | ${"2026-04-14"} | ${"days"}   | ${"tamil"}   | ${"P365D"}
    ${"2026-04-14"} | ${"2026-04-14"} | ${"years"}  | ${"tamil"}   | ${"PT0S"}
  `(
    "diffs $date1 to $date2 in $unit under rule '$rule' as $expected",
    ({ date1, date2, unit, rule, expected }) => {
      expect(
        diffDateAsDurationInHinduSolarCalendar(date1, date2, unit, rule),
      ).toBe(expected);
    },
  );

  it.each`
    date1           | date2           | unit       | label
    ${"2026-02-30"} | ${"2026-12-24"} | ${"days"}  | ${"a bad first date"}
    ${"2026-12-24"} | ${"2026-02-30"} | ${"days"}  | ${"a bad second date"}
    ${"1983-04-13"} | ${"2026-12-24"} | ${"days"}  | ${"a date before the range"}
    ${"2026-12-24"} | ${"2123-04-16"} | ${"days"}  | ${"a date after the range"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"hours"} | ${"a time unit"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"eons"}  | ${"an unknown unit"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInHinduSolarCalendar(
        date1,
        date2,
        unit as never,
        "tamil",
      ),
    ).toBe("");
  });

  it("returns '' for an unknown or missing rule", () => {
    const call = diffDateAsDurationInHinduSolarCalendar as (
      ...args: unknown[]
    ) => string;
    for (const rule of ["bangla", "Tamil", "toString", null, undefined]) {
      expect(call("2026-12-23", "2026-12-24", "days", rule), String(rule)).toBe(
        "",
      );
    }
    expect(call("2026-12-23", "2026-12-24", "days")).toBe("");
  });

  it("returns '' for a date or rule of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      const bad = make() as never;
      expect(
        diffDateAsDurationInHinduSolarCalendar(
          bad,
          "2026-12-24",
          "days",
          "tamil",
        ),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInHinduSolarCalendar(
          "2026-12-24",
          bad,
          "days",
          "tamil",
        ),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInHinduSolarCalendar(
          "2026-12-23",
          "2026-12-24",
          "days",
          bad,
        ),
        kind,
      ).toBe("");
    }
  });
});
