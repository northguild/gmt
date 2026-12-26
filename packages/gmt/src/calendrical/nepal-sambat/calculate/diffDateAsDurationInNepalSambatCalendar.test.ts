import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { diffDateAsDurationInNepalSambatCalendar } from "./diffDateAsDurationInNepalSambatCalendar";

describe("diffDateAsDurationInNepalSambatCalendar", () => {
  it.each`
    date1           | date2           | unit        | expected
    ${"2025-10-22"} | ${"2026-11-10"} | ${"years"}  | ${"P1Y"}
    ${"2025-10-22"} | ${"2026-11-10"} | ${"year"}   | ${"P1Y"}
    ${"2025-10-22"} | ${"2026-11-10"} | ${"months"} | ${"P13M"}
    ${"2026-11-10"} | ${"2025-10-22"} | ${"years"}  | ${"-P1Y"}
    ${"2025-10-22"} | ${"2025-10-31"} | ${"weeks"}  | ${"P1W2D"}
    ${"2025-10-22"} | ${"2026-11-10"} | ${"days"}   | ${"P384D"}
    ${"2026-12-24"} | ${"2026-12-24"} | ${"years"}  | ${"PT0S"}
  `(
    "diffs $date1 to $date2 in $unit as $expected",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInNepalSambatCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it.each`
    date1           | date2           | unit       | label
    ${"2026-02-30"} | ${"2026-12-24"} | ${"days"}  | ${"a bad first date"}
    ${"2026-12-24"} | ${"2026-02-30"} | ${"days"}  | ${"a bad second date"}
    ${"2025-04-13"} | ${"2026-12-24"} | ${"days"}  | ${"a date before the range"}
    ${"2026-12-24"} | ${"2028-10-19"} | ${"days"}  | ${"a date after the range"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"hours"} | ${"a time unit"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"eons"}  | ${"an unknown unit"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInNepalSambatCalendar(date1, date2, unit as never),
    ).toBe("");
  });

  it("returns '' for a date of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      const bad = make() as never;
      expect(
        diffDateAsDurationInNepalSambatCalendar(bad, "2026-12-24", "days"),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInNepalSambatCalendar("2026-12-24", bad, "days"),
        kind,
      ).toBe("");
    }
  });
});
