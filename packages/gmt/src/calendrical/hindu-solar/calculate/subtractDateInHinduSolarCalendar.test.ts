import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInHinduSolarCalendar } from "./subtractDateInHinduSolarCalendar";

describe("subtractDateInHinduSolarCalendar", () => {
  // Month starts from Rashtriya Panchang 2025-26 (and 2026-04-14, 2026-04-15).
  it.each`
    iso             | units            | rule           | expected        | note
    ${"2026-04-14"} | ${{ years: 1 }}  | ${"tamil"}     | ${"2025-04-14"} | ${"1 Chittirai"}
    ${"2026-04-15"} | ${{ years: 1 }}  | ${"bengali"}   | ${"2025-04-15"} | ${"1 Vaisakha"}
    ${"2026-08-17"} | ${{ years: 1 }}  | ${"malayalam"} | ${"2025-08-17"} | ${"1 Chingam"}
    ${"2026-04-14"} | ${{ months: 1 }} | ${"odia"}      | ${"2026-03-14"} | ${"1 Vaisakha to 1 Chaitra"}
    ${"2026-04-14"} | ${{ days: 1 }}   | ${"tamil"}     | ${"2026-04-13"} | ${"into the year before"}
    ${"2026-04-22"} | ${{ weeks: 1 }}  | ${"tamil"}     | ${"2026-04-15"} | ${"seven days"}
  `(
    "subtracts $units from $iso under rule '$rule' as $expected ($note)",
    ({ iso, units, rule, expected }) => {
      expect(subtractDateInHinduSolarCalendar(iso, units, rule)).toBe(expected);
    },
  );

  // 2026-08-17 is day 32 of the Bengali fourth month; the third runs from 2026-06-16 to
  // 2026-07-16 and has 31.
  it("clamps day 32 to 31, or returns '' with reject", () => {
    expect(
      subtractDateInHinduSolarCalendar("2026-08-17", { months: 1 }, "bengali"),
    ).toBe("2026-07-16");
    expect(
      subtractDateInHinduSolarCalendar("2026-08-17", { months: 1 }, "bengali", {
        overflow: "reject",
      }),
    ).toBe("");
  });

  it.each`
    iso             | units           | rule           | label
    ${"1983-04-14"} | ${{ days: 1 }}  | ${"tamil"}     | ${"a result before the range"}
    ${"1983-08-17"} | ${{ years: 1 }} | ${"malayalam"} | ${"a year before the range"}
    ${"2123-04-16"} | ${{ days: 1 }}  | ${"odia"}      | ${"a start after the range"}
    ${"2026-02-30"} | ${{ days: 1 }}  | ${"tamil"}     | ${"a date that does not exist"}
    ${"2026-12-24"} | ${{ hours: 1 }} | ${"tamil"}     | ${"a time key"}
  `("returns '' for $label", ({ iso, units, rule }) => {
    expect(subtractDateInHinduSolarCalendar(iso, units, rule)).toBe("");
  });

  it("returns '' for an unknown or missing rule", () => {
    const call = subtractDateInHinduSolarCalendar as (
      ...args: unknown[]
    ) => string;
    for (const rule of ["bangla", "Tamil", "toString", null, undefined]) {
      expect(call("2026-12-24", { days: 1 }, rule), String(rule)).toBe("");
    }
  });

  it("returns '' for a value or rule of any other type", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInHinduSolarCalendar(
          make() as string,
          { days: 1 },
          "tamil",
        ),
        kind,
      ).toBe("");
      expect(
        subtractDateInHinduSolarCalendar(
          "2026-12-24",
          { days: 1 },
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });
});
