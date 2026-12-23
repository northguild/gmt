import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInThaiLunarCalendar } from "./addDateInThaiLunarCalendar";

describe("addDateInThaiLunarCalendar", () => {
  it.each`
    iso                | units                    | expected           | why
    ${"2026-06-29"}    | ${{ years: 1 }}          | ${"2027-07-18"}    | ${"M07L 15 to M08 15, constrained"}
    ${"2025-06-25"}    | ${{ years: 1 }}          | ${"2026-06-14"}    | ${"M07 30 to M07 29, constrained"}
    ${"2024-05-22"}    | ${{ years: 1 }}          | ${"2025-05-11"}    | ${"M06 15"}
    ${"2023-06-03"}    | ${{ years: 1 }}          | ${"2024-06-21"}    | ${"M07 15"}
    ${"2026-07-29"}    | ${{ years: 1 }}          | ${"2027-07-18"}    | ${"M08 15"}
    ${"2025-11-21"}    | ${{ months: 13 }}        | ${"2026-12-10"}    | ${"a leap-month year has 13 months"}
    ${"2024-12-01"}    | ${{ months: 12 }}        | ${"2025-11-21"}    | ${"a leap-day year has 12 months"}
    ${"2026-05-31"}    | ${{ months: 1 }}         | ${"2026-06-29"}    | ${"M07 to M07L"}
    ${"2026-05-31"}    | ${{ months: 2 }}         | ${"2026-07-29"}    | ${"M07 to M08"}
    ${"2026-06-29"}    | ${{ months: 1 }}         | ${"2026-07-29"}    | ${"M07L to M08"}
    ${"2025-06-25"}    | ${{ months: 1 }}         | ${"2025-07-25"}    | ${"M07 30 to M08 30"}
    ${"2026-12-22"}    | ${{ months: 0 }}         | ${"2026-12-22"}    | ${"no change"}
    ${"2026-12-22"}    | ${{ days: 1 }}           | ${"2026-12-23"}    | ${"one day"}
    ${"2026-12-22"}    | ${{ weeks: 2, days: 2 }} | ${"2027-01-07"}    | ${"16 days"}
    ${"1991-12-07"}    | ${{ days: 1 }}           | ${"1991-12-08"}    | ${"the first day, forward"}
    ${"+275760-09-12"} | ${{ days: 1 }}           | ${"+275760-09-13"} | ${"the last date itself"}
    ${"1994-07-22"}    | ${{ years: 1 }}          | ${"1995-07-11"}    | ${"M08 15, into a year the published calendar starts"}
    ${"1997-07-04"}    | ${{ years: 1 }}          | ${"1998-06-23"}    | ${"M07 30 to M07 29, constrained"}
  `("adds $units to $iso as $expected ($why)", ({ iso, units, expected }) => {
    expect(addDateInThaiLunarCalendar(iso, units)).toBe(expected);
  });

  it.each`
    iso
    ${"2026-06-29"}
    ${"2025-06-25"}
    ${"1997-07-04"}
  `("returns '' for one year on $iso under reject", ({ iso }) => {
    expect(
      addDateInThaiLunarCalendar(iso, { years: 1 }, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    iso             | units             | expected
    ${"2024-05-22"} | ${{ years: 1 }}   | ${"2025-05-11"}
    ${"2023-06-03"} | ${{ years: 1 }}   | ${"2024-06-21"}
    ${"2026-07-29"} | ${{ years: 1 }}   | ${"2027-07-18"}
    ${"2025-11-21"} | ${{ months: 13 }} | ${"2026-12-10"}
    ${"2024-12-01"} | ${{ months: 12 }} | ${"2025-11-21"}
    ${"2026-05-31"} | ${{ months: 1 }}  | ${"2026-06-29"}
    ${"2026-05-31"} | ${{ months: 2 }}  | ${"2026-07-29"}
    ${"2026-06-29"} | ${{ months: 1 }}  | ${"2026-07-29"}
    ${"2025-06-25"} | ${{ months: 1 }}  | ${"2025-07-25"}
    ${"2026-12-22"} | ${{ months: 0 }}  | ${"2026-12-22"}
    ${"1994-07-22"} | ${{ years: 1 }}   | ${"1995-07-11"}
  `(
    "keeps $units on $iso as $expected under reject, where nothing clamps",
    ({ iso, units, expected }) => {
      expect(
        addDateInThaiLunarCalendar(iso, units, { overflow: "reject" }),
      ).toBe(expected);
    },
  );

  it("treats an omitted, empty and explicit constrain option alike", () => {
    const clamped = addDateInThaiLunarCalendar("2026-06-29", { years: 1 });
    expect(addDateInThaiLunarCalendar("2026-06-29", { years: 1 }, {})).toBe(
      clamped,
    );
    expect(
      addDateInThaiLunarCalendar(
        "2026-06-29",
        { years: 1 },
        { overflow: "constrain" },
      ),
    ).toBe(clamped);
  });

  it.each`
    iso                            | units                        | label
    ${"1991-12-07"}                | ${{ days: -1 }}              | ${"the day before the first date"}
    ${"1991-12-07"}                | ${{ months: -1 }}            | ${"a month before the first date"}
    ${"1991-12-06"}                | ${{ days: 1 }}               | ${"a start before the first date"}
    ${"+275760-09-13"}             | ${{ days: 1 }}               | ${"past the last date"}
    ${"-271821-04-19"}             | ${{ days: -1 }}              | ${"before the first ISO date"}
    ${"2026-12-22"}                | ${{ years: 1_000_000 }}      | ${"a million years"}
    ${"2026-12-22"}                | ${{ months: 4_294_967_295 }} | ${"the largest 32-bit month count"}
    ${"2026-12-22"}                | ${{}}                        | ${"no amounts"}
    ${"2026-12-22"}                | ${{ years: 1, days: -1 }}    | ${"mixed signs"}
    ${"2026-12-22"}                | ${{ hours: 1 }}              | ${"a time key"}
    ${"2026-12-22"}                | ${{ month: 1 }}              | ${"a singular key"}
    ${"2026-12-22"}                | ${{ months: 1.5 }}           | ${"a fractional amount"}
    ${"2026-12-22"}                | ${{ months: Number.NaN }}    | ${"NaN"}
    ${"2026-12-22"}                | ${{ months: Infinity }}      | ${"Infinity"}
    ${"2026-12-22"}                | ${{ months: "1" }}           | ${"a string amount"}
    ${"2026-12-22"}                | ${{ days: 1e21 }}            | ${"an amount of 1e21"}
    ${"2026-12-22"}                | ${null}                      | ${"null units"}
    ${"2024-02-30"}                | ${{ days: 1 }}               | ${"a date that does not exist"}
    ${"2024-01-07T00:00"}          | ${{ days: 1 }}               | ${"a date-time"}
    ${"2026-12-22[u-ca=buddhist]"} | ${{ days: 1 }}               | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInThaiLunarCalendar(iso, units as never)).toBe("");
  });

  it("returns '' for overflow x and for null options", () => {
    expect(
      addDateInThaiLunarCalendar(
        "2026-12-22",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
    expect(
      addDateInThaiLunarCalendar("2026-12-22", { months: 1 }, null as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInThaiLunarCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
