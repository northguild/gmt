import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInNepalSambatCalendar } from "./subtractDateInNepalSambatCalendar";

describe("subtractDateInNepalSambatCalendar", () => {
  it.each`
    iso             | units             | expected        | note
    ${"2026-11-10"} | ${{ years: 1 }}   | ${"2025-10-22"} | ${"a year"}
    ${"2026-10-11"} | ${{ months: 12 }} | ${"2025-10-22"} | ${"Anala counts"}
    ${"2026-07-01"} | ${{ years: 1 }}   | ${"2025-06-12"} | ${"second day to one day"}
    ${"2025-04-21"} | ${{ weeks: 1 }}   | ${"2025-04-14"} | ${"seven days"}
  `(
    "subtracts $units from $iso as $expected ($note)",
    ({ iso, units, expected }) => {
      expect(subtractDateInNepalSambatCalendar(iso, units)).toBe(expected);
    },
  );

  it("returns '' for a skipped day with reject", () => {
    expect(
      subtractDateInNepalSambatCalendar(
        "2026-05-18",
        { months: -1 },
        { overflow: "reject" },
      ),
    ).toBe("");
  });

  it.each`
    iso             | units           | label
    ${"2025-04-14"} | ${{ days: 1 }}  | ${"a result before the range"}
    ${"2028-10-18"} | ${{ days: -1 }} | ${"a result past the range"}
    ${"2028-10-19"} | ${{ days: 1 }}  | ${"a start after the range"}
    ${"2026-02-30"} | ${{ days: 1 }}  | ${"a date that does not exist"}
    ${"2026-12-24"} | ${{ hours: 1 }} | ${"a time key"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInNepalSambatCalendar(iso, units)).toBe("");
  });

  it("returns '' for a value of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInNepalSambatCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
