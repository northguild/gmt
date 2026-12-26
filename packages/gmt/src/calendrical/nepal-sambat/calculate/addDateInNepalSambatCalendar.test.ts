import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInNepalSambatCalendar } from "./addDateInNepalSambatCalendar";

describe("addDateInNepalSambatCalendar", () => {
  it.each`
    iso             | units             | expected        | note
    ${"2025-10-22"} | ${{ years: 1 }}   | ${"2026-11-10"} | ${"a year"}
    ${"2025-10-22"} | ${{ months: 12 }} | ${"2026-10-11"} | ${"Anala counts"}
    ${"2025-10-22"} | ${{ months: 13 }} | ${"2026-11-10"} | ${"thirteen months"}
    ${"2026-05-17"} | ${{ years: 1 }}   | ${"2027-06-05"} | ${"no Anala"}
    ${"2026-05-18"} | ${{ months: 1 }}  | ${"2026-06-16"} | ${"skipped day"}
    ${"2026-02-18"} | ${{ months: 1 }}  | ${"2026-03-20"} | ${"skipped first day"}
    ${"2026-07-01"} | ${{ years: -1 }}  | ${"2025-06-12"} | ${"a year back"}
    ${"2025-04-14"} | ${{ years: 3 }}   | ${"2028-04-10"} | ${"three years"}
  `("adds $units to $iso as $expected ($note)", ({ iso, units, expected }) => {
    expect(addDateInNepalSambatCalendar(iso, units)).toBe(expected);
  });

  it.each`
    iso             | units
    ${"2026-05-17"} | ${{ years: 1 }}
    ${"2026-05-18"} | ${{ months: 1 }}
    ${"2026-02-18"} | ${{ months: 1 }}
  `("returns '' for $units on $iso with reject", ({ iso, units }) => {
    expect(
      addDateInNepalSambatCalendar(iso, units, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    iso             | units                     | label
    ${"2025-04-14"} | ${{ years: 4 }}           | ${"a result past the range"}
    ${"2028-09-19"} | ${{ months: 1 }}          | ${"a month past the range"}
    ${"2025-04-14"} | ${{ days: -1 }}           | ${"a result before the range"}
    ${"2025-04-28"} | ${{ months: -2 }}         | ${"a month before the range"}
    ${"2025-04-14"} | ${{ months: -6 }}         | ${"a month before the table"}
    ${"2025-04-13"} | ${{ days: 1 }}            | ${"a start before the range"}
    ${"2026-12-24"} | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-24"} | ${{ hours: 1 }}           | ${"a time key"}
    ${"2026-02-30"} | ${{ days: 1 }}            | ${"a date that does not exist"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInNepalSambatCalendar(iso, units)).toBe("");
  });

  it("returns '' for an unknown overflow or options that are not an object", () => {
    for (const options of [{ overflow: "clip" }, null, "reject"]) {
      expect(
        addDateInNepalSambatCalendar(
          "2026-12-24",
          { days: 1 },
          options as never,
        ),
      ).toBe("");
    }
  });

  it("returns '' for a value of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInNepalSambatCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
