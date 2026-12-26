import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInBikramSambatCalendar } from "./addDateInBikramSambatCalendar";

describe("addDateInBikramSambatCalendar", () => {
  it.each`
    iso             | units             | expected        | note
    ${"2025-04-14"} | ${{ years: 1 }}   | ${"2026-04-14"} | ${"a year"}
    ${"2026-04-14"} | ${{ months: 1 }}  | ${"2026-05-15"} | ${"a month of 31 days"}
    ${"2026-04-14"} | ${{ months: 12 }} | ${"2027-04-14"} | ${"twelve months"}
    ${"2026-07-16"} | ${{ months: 1 }}  | ${"2026-08-16"} | ${"day 32 to 31"}
    ${"2025-04-13"} | ${{ years: 1 }}   | ${"2026-04-13"} | ${"day 31 to 30"}
    ${"1989-02-12"} | ${{ years: 1 }}   | ${"1990-02-12"} | ${"onto a published start"}
    ${"2026-12-24"} | ${{ months: -9 }} | ${"2026-03-23"} | ${"nine months back"}
    ${"1943-04-14"} | ${{ years: 179 }} | ${"2122-04-16"} | ${"the last year"}
  `("adds $units to $iso as $expected ($note)", ({ iso, units, expected }) => {
    expect(addDateInBikramSambatCalendar(iso, units)).toBe(expected);
  });

  it.each`
    iso             | units
    ${"2026-07-16"} | ${{ months: 1 }}
    ${"2025-04-13"} | ${{ years: 1 }}
  `("returns '' for $units on $iso with reject", ({ iso, units }) => {
    expect(
      addDateInBikramSambatCalendar(iso, units, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    iso             | units                     | label
    ${"1943-04-14"} | ${{ years: 180 }}         | ${"a result past the range"}
    ${"1943-04-14"} | ${{ days: -1 }}           | ${"a result before the range"}
    ${"2123-04-16"} | ${{ days: -1 }}           | ${"a start after the range"}
    ${"2026-12-24"} | ${{ years: 300000 }}      | ${"far past the table"}
    ${"2026-12-24"} | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-24"} | ${{ hours: 1 }}           | ${"a time key"}
    ${"2026-12-24"} | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2026-02-30"} | ${{ days: 1 }}            | ${"a date that does not exist"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInBikramSambatCalendar(iso, units)).toBe("");
  });

  it("returns '' for an unknown overflow or options that are not an object", () => {
    for (const options of [{ overflow: "clip" }, null, "reject"]) {
      expect(
        addDateInBikramSambatCalendar(
          "2026-12-24",
          { days: 1 },
          options as never,
        ),
      ).toBe("");
    }
  });

  it("returns '' for a value or units of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInBikramSambatCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
