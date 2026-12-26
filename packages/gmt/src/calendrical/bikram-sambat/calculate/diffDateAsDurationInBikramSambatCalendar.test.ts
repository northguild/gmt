import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { diffDateAsDurationInBikramSambatCalendar } from "./diffDateAsDurationInBikramSambatCalendar";

describe("diffDateAsDurationInBikramSambatCalendar", () => {
  it.each`
    date1           | date2           | unit        | expected
    ${"2025-04-14"} | ${"2026-04-14"} | ${"years"}  | ${"P1Y"}
    ${"2025-04-14"} | ${"2026-04-14"} | ${"year"}   | ${"P1Y"}
    ${"2025-04-14"} | ${"2026-04-14"} | ${"months"} | ${"P12M"}
    ${"2026-07-16"} | ${"2026-08-16"} | ${"months"} | ${"P31D"}
    ${"2026-04-14"} | ${"2026-05-15"} | ${"months"} | ${"P1M"}
    ${"2025-04-14"} | ${"2025-04-22"} | ${"weeks"}  | ${"P1W1D"}
    ${"2025-04-14"} | ${"2026-04-14"} | ${"days"}   | ${"P365D"}
    ${"2026-04-14"} | ${"2025-04-14"} | ${"years"}  | ${"-P1Y"}
    ${"2026-04-14"} | ${"2026-04-14"} | ${"years"}  | ${"PT0S"}
  `(
    "diffs $date1 to $date2 in $unit as $expected",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInBikramSambatCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it.each`
    date1           | date2           | unit       | label
    ${"2026-02-30"} | ${"2026-12-24"} | ${"days"}  | ${"a bad first date"}
    ${"2026-12-24"} | ${"2026-02-30"} | ${"days"}  | ${"a bad second date"}
    ${"1943-04-13"} | ${"2026-12-24"} | ${"days"}  | ${"a date before the range"}
    ${"2026-12-24"} | ${"2123-04-16"} | ${"days"}  | ${"a date after the range"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"hours"} | ${"a time unit"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"eons"}  | ${"an unknown unit"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInBikramSambatCalendar(date1, date2, unit as never),
    ).toBe("");
  });

  it("returns '' for a date of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      const bad = make() as never;
      expect(
        diffDateAsDurationInBikramSambatCalendar(bad, "2026-12-24", "days"),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInBikramSambatCalendar("2026-12-24", bad, "days"),
        kind,
      ).toBe("");
    }
  });
});
