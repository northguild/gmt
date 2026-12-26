import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInBikramSambatCalendar } from "./subtractDateInBikramSambatCalendar";

describe("subtractDateInBikramSambatCalendar", () => {
  it.each`
    iso             | units             | expected        | note
    ${"2026-04-14"} | ${{ years: 1 }}   | ${"2025-04-14"} | ${"a year"}
    ${"2026-05-15"} | ${{ months: 1 }}  | ${"2026-04-14"} | ${"a month of 31 days"}
    ${"2027-04-14"} | ${{ months: 12 }} | ${"2026-04-14"} | ${"twelve months"}
    ${"2026-04-14"} | ${{ days: 1 }}    | ${"2026-04-13"} | ${"into the year before"}
    ${"2025-04-21"} | ${{ weeks: 1 }}   | ${"2025-04-14"} | ${"seven days"}
  `(
    "subtracts $units from $iso as $expected ($note)",
    ({ iso, units, expected }) => {
      expect(subtractDateInBikramSambatCalendar(iso, units)).toBe(expected);
    },
  );

  // 2026-08-16 is 31 Shrawan 2083; the month before, Ashadh, has 32 days, and Shrawan has 31.
  it("clamps day 32 to 31, or returns '' with reject", () => {
    expect(
      subtractDateInBikramSambatCalendar("2026-07-16", { months: -1 }),
    ).toBe("2026-08-16");
    expect(
      subtractDateInBikramSambatCalendar(
        "2026-07-16",
        { months: -1 },
        { overflow: "reject" },
      ),
    ).toBe("");
  });

  it.each`
    iso             | units           | label
    ${"1943-04-14"} | ${{ days: 1 }}  | ${"a result before the range"}
    ${"2123-04-15"} | ${{ days: -1 }} | ${"a result past the range"}
    ${"2123-04-16"} | ${{ days: 1 }}  | ${"a start after the range"}
    ${"2026-02-30"} | ${{ days: 1 }}  | ${"a date that does not exist"}
    ${"2026-12-24"} | ${{ hours: 1 }} | ${"a time key"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInBikramSambatCalendar(iso, units)).toBe("");
  });

  it("returns '' for a value of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInBikramSambatCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
