import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInThaiLunarCalendar } from "./subtractDateInThaiLunarCalendar";

describe("subtractDateInThaiLunarCalendar", () => {
  it.each`
    iso             | units             | expected        | why
    ${"2026-07-29"} | ${{ years: 1 }}   | ${"2025-07-10"} | ${"M08 15"}
    ${"2027-07-18"} | ${{ years: 1 }}   | ${"2026-07-29"} | ${"M08 15"}
    ${"2026-06-29"} | ${{ years: 1 }}   | ${"2025-07-10"} | ${"no M07L that year: M08 15, constrained"}
    ${"2025-06-25"} | ${{ years: 1 }}   | ${"2024-07-05"} | ${"M07 30 to M07 29, constrained"}
    ${"2025-06-25"} | ${{ months: 1 }}  | ${"2025-05-26"} | ${"M07 30 to M06 30"}
    ${"2026-12-10"} | ${{ months: 13 }} | ${"2025-11-21"} | ${"a leap-month year has 13 months"}
    ${"2025-11-21"} | ${{ months: 12 }} | ${"2024-12-01"} | ${"a leap-day year has 12 months"}
    ${"2026-06-29"} | ${{ months: 1 }}  | ${"2026-05-31"} | ${"M07L to M07"}
    ${"2026-07-29"} | ${{ months: 1 }}  | ${"2026-06-29"} | ${"M08 to M07L"}
    ${"2026-12-23"} | ${{ days: 1 }}    | ${"2026-12-22"} | ${"one day"}
    ${"1991-12-08"} | ${{ days: 1 }}    | ${"1991-12-07"} | ${"the first date itself"}
    ${"1995-07-11"} | ${{ years: 1 }}   | ${"1994-07-22"} | ${"M08 15, out of a year the published calendar starts"}
  `(
    "subtracts $units from $iso as $expected ($why)",
    ({ iso, units, expected }) => {
      expect(subtractDateInThaiLunarCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso
    ${"2026-06-29"}
    ${"2025-06-25"}
  `("returns '' for one year from $iso under reject", ({ iso }) => {
    expect(
      subtractDateInThaiLunarCalendar(
        iso,
        { years: 1 },
        { overflow: "reject" },
      ),
    ).toBe("");
  });

  it.each`
    iso             | units            | expected
    ${"2026-07-29"} | ${{ years: 1 }}  | ${"2025-07-10"}
    ${"2025-06-25"} | ${{ months: 1 }} | ${"2025-05-26"}
  `(
    "keeps $units from $iso as $expected under reject, where nothing clamps",
    ({ iso, units, expected }) => {
      expect(
        subtractDateInThaiLunarCalendar(iso, units, { overflow: "reject" }),
      ).toBe(expected);
    },
  );

  it.each`
    iso                | units                     | label
    ${"1991-12-07"}    | ${{ days: 1 }}            | ${"the day before the first date"}
    ${"1991-12-07"}    | ${{ months: 1 }}          | ${"a month before the first date"}
    ${"1991-12-08"}    | ${{ days: 2 }}            | ${"two days before the first date"}
    ${"+275760-09-13"} | ${{ days: -1 }}           | ${"past the last date"}
    ${"-271821-04-19"} | ${{ days: 1 }}            | ${"before the first ISO date"}
    ${"2026-12-22"}    | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-22"}    | ${{ hours: 1 }}           | ${"a time key"}
    ${"2024-02-30"}    | ${{ days: 1 }}            | ${"a date that does not exist"}
    ${"2026-12-22"}    | ${{}}                     | ${"no amounts"}
    ${"2026-12-22"}    | ${null}                   | ${"null units"}
    ${"2026-12-22"}    | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2026-12-22"}    | ${{ months: "1" }}        | ${"a string amount"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInThaiLunarCalendar(iso, units as never)).toBe("");
  });

  it("returns '' for overflow x and for null options", () => {
    expect(
      subtractDateInThaiLunarCalendar(
        "2026-12-22",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
    expect(
      subtractDateInThaiLunarCalendar(
        "2026-12-22",
        { months: 1 },
        null as never,
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInThaiLunarCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
