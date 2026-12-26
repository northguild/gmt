import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInHinduSolarCalendar } from "./addDateInHinduSolarCalendar";

describe("addDateInHinduSolarCalendar", () => {
  it.each`
    iso             | units                    | rule           | expected        | note
    ${"2026-08-17"} | ${{ months: 1 }}         | ${"bengali"}   | ${"2026-09-17"} | ${"day 32 to 31"}
    ${"2026-04-14"} | ${{ years: 1 }}          | ${"tamil"}     | ${"2027-04-14"} | ${"1 Chittirai"}
    ${"2026-07-16"} | ${{ years: 1 }}          | ${"tamil"}     | ${"2027-07-16"} | ${"day 32 to 31"}
    ${"2026-08-16"} | ${{ years: 1 }}          | ${"odia"}      | ${"2027-08-16"} | ${"day 32 to 31"}
    ${"2025-08-17"} | ${{ years: 1 }}          | ${"malayalam"} | ${"2026-08-17"} | ${"1 Chingam"}
    ${"2026-08-17"} | ${{ days: 1 }}           | ${"bengali"}   | ${"2026-08-18"} | ${"into the next month"}
    ${"2026-04-14"} | ${{ weeks: 1, days: 1 }} | ${"tamil"}     | ${"2026-04-22"} | ${"eight days"}
  `(
    "adds $units to $iso under rule '$rule' as $expected ($note)",
    ({ iso, units, rule, expected }) => {
      expect(addDateInHinduSolarCalendar(iso, units, rule)).toBe(expected);
    },
  );

  it.each`
    iso             | units            | rule
    ${"2026-08-17"} | ${{ months: 1 }} | ${"bengali"}
    ${"2026-07-16"} | ${{ years: 1 }}  | ${"tamil"}
    ${"2026-08-16"} | ${{ years: 1 }}  | ${"odia"}
  `(
    "returns '' for $units on $iso under rule '$rule' with reject",
    ({ iso, units, rule }) => {
      expect(
        addDateInHinduSolarCalendar(iso, units, rule, { overflow: "reject" }),
      ).toBe("");
    },
  );

  it.each`
    iso             | units                | rule           | label
    ${"2123-04-15"} | ${{ days: 1 }}       | ${"tamil"}     | ${"a result past the range"}
    ${"2122-04-15"} | ${{ years: 1 }}      | ${"odia"}      | ${"a year past the range"}
    ${"1983-08-17"} | ${{ days: -1 }}      | ${"malayalam"} | ${"a result before the range"}
    ${"1983-04-15"} | ${{ months: -1 }}    | ${"bengali"}   | ${"a month before the range"}
    ${"2026-04-14"} | ${{ years: 300000 }} | ${"tamil"}     | ${"far past the table"}
    ${"1983-04-13"} | ${{ days: 1 }}       | ${"tamil"}     | ${"a start before the range"}
    ${"2123-04-16"} | ${{ days: -1 }}      | ${"tamil"}     | ${"a start after the range"}
  `("returns '' for $label", ({ iso, units, rule }) => {
    expect(addDateInHinduSolarCalendar(iso, units, rule)).toBe("");
  });

  it.each`
    iso                           | units                     | label
    ${"2026-12-24"}               | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-24"}               | ${{}}                     | ${"no amounts"}
    ${"2026-12-24"}               | ${{ hours: 1 }}           | ${"a time key"}
    ${"2026-12-24"}               | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2026-02-30"}               | ${{ days: 1 }}            | ${"a date that does not exist"}
    ${"2026-01-07[u-ca=gregory]"} | ${{ days: 1 }}            | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInHinduSolarCalendar(iso, units, "tamil")).toBe("");
  });

  it("returns '' for an unknown or missing rule, or options in its place", () => {
    const call = addDateInHinduSolarCalendar as (...args: unknown[]) => string;
    for (const rule of ["bangla", "Tamil", "toString", null, undefined]) {
      expect(call("2026-12-24", { days: 1 }, rule), String(rule)).toBe("");
    }
    expect(call("2026-12-24", { days: 1 })).toBe("");
    expect(call("2026-12-24", { days: 1 }, { overflow: "reject" })).toBe("");
  });

  it("returns '' for an unknown overflow or options that are not an object", () => {
    for (const options of [{ overflow: "clip" }, null, "reject"]) {
      expect(
        addDateInHinduSolarCalendar(
          "2026-12-24",
          { days: 1 },
          "tamil",
          options as never,
        ),
      ).toBe("");
    }
  });

  it("returns '' for a value or rule of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInHinduSolarCalendar(make() as string, { days: 1 }, "tamil"),
        kind,
      ).toBe("");
      expect(
        addDateInHinduSolarCalendar("2026-12-24", { days: 1 }, make() as never),
        kind,
      ).toBe("");
    }
  });
});
