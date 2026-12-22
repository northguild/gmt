import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInBurmeseCalendar } from "./subtractDateInBurmeseCalendar";

describe("subtractDateInBurmeseCalendar", () => {
  it.each`
    iso             | units             | expected        | burmese
    ${"2027-04-07"} | ${{ years: 1 }}   | ${"2026-03-18"} | ${"1389 M01 1 -> 1388 M01 1"}
    ${"2026-07-15"} | ${{ months: 1 }}  | ${"2026-06-15"} | ${"M04 1 -> M03L 1"}
    ${"2026-06-15"} | ${{ months: 1 }}  | ${"2026-05-16"} | ${"M03L 1 -> M03 1"}
    ${"2027-07-04"} | ${{ months: 1 }}  | ${"2027-06-05"} | ${"1389 M04 1 -> M03 1, no intercalary month"}
    ${"2026-06-29"} | ${{ years: 1 }}   | ${"2025-07-09"} | ${"1387 has no M03L: 1387 M04 15, constrained"}
    ${"2026-06-29"} | ${{ years: 3 }}   | ${"2023-07-02"} | ${"1388 M03L 15 -> 1385 M03L 15"}
    ${"2024-07-20"} | ${{ years: 1 }}   | ${"2023-08-01"} | ${"1386 M04 15 -> 1385 M04 15, never M03L"}
    ${"2027-07-18"} | ${{ months: 13 }} | ${"2026-06-29"} | ${"1389 M04 15 back over a watat year"}
    ${"2026-06-15"} | ${{ days: 1 }}    | ${"2026-06-14"} | ${"M03L 1 - 1 day is Nayon 30"}
    ${"2029-06-11"} | ${{ days: 1 }}    | ${"2029-06-10"} | ${"M03L 1 - 1 day is Nayon 29 in a little watat year"}
    ${"1950-03-18"} | ${{ years: 1 }}   | ${"1949-03-29"} | ${"1312 M01 1 -> 1311 M01 1, across the era"}
    ${"1856-05-03"} | ${{ years: 1 }}   | ${"1855-04-15"} | ${"1218 M01 29 -> 1217 M01 29, the first date"}
    ${"1855-04-16"} | ${{ days: 1 }}    | ${"1855-04-15"} | ${"the first date itself"}
    ${"2026-12-20"} | ${{ days: 1 }}    | ${"2026-12-19"} | ${"one day"}
  `(
    "subtracts $units from $iso as $expected ($burmese)",
    ({ iso, units, expected }) => {
      expect(subtractDateInBurmeseCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units
    ${"2026-06-29"} | ${{ years: 1 }}
    ${"2026-06-29"} | ${{ years: 2 }}
  `("returns '' for $units from $iso under reject", ({ iso, units }) => {
    expect(
      subtractDateInBurmeseCalendar(iso, units, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    iso                | units                     | label
    ${"1855-04-15"}    | ${{ days: 1 }}            | ${"the day before the first date"}
    ${"1855-04-15"}    | ${{ months: 1 }}          | ${"a month before the first date"}
    ${"1855-04-16"}    | ${{ days: 2 }}            | ${"two days before the first date"}
    ${"-271821-04-19"} | ${{ days: 1 }}            | ${"before the first ISO date"}
    ${"2026-12-20"}    | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-20"}    | ${{ hours: 1 }}           | ${"a time key"}
    ${"2024-02-30"}    | ${{ days: 1 }}            | ${"a date that does not exist"}
    ${"2026-12-20"}    | ${{}}                     | ${"no amounts"}
    ${"2026-12-20"}    | ${null}                   | ${"null units"}
    ${"2026-12-20"}    | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2026-12-20"}    | ${{ months: "1" }}        | ${"a string amount"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInBurmeseCalendar(iso, units)).toBe("");
  });

  it("returns '' for null options", () => {
    expect(
      subtractDateInBurmeseCalendar("2026-12-20", { months: 1 }, null as never),
    ).toBe("");
  });

  it("returns '' for overflow x", () => {
    expect(
      subtractDateInBurmeseCalendar(
        "2026-12-20",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInBurmeseCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
