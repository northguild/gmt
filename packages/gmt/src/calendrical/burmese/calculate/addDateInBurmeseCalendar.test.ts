import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInBurmeseCalendar } from "./addDateInBurmeseCalendar";

describe("addDateInBurmeseCalendar", () => {
  it.each`
    iso                | units             | expected           | burmese
    ${"2026-06-29"}    | ${{ years: 1 }}   | ${"2027-07-18"}    | ${"1388 M03L 15 -> 1389 M04 15, constrained"}
    ${"2026-06-29"}    | ${{ years: 3 }}   | ${"2029-06-25"}    | ${"1391 is a little watat year, so M03L stays"}
    ${"2023-07-02"}    | ${{ years: 1 }}   | ${"2024-07-20"}    | ${"1385 M03L 15 -> 1386 M04 15, constrained"}
    ${"2023-07-02"}    | ${{ years: 3 }}   | ${"2026-06-29"}    | ${"1388 is a watat year, so M03L stays"}
    ${"2015-07-01"}    | ${{ years: 1 }}   | ${"2016-07-19"}    | ${"1377 M03L 15 -> 1378 M04 15, constrained"}
    ${"2026-06-14"}    | ${{ years: 1 }}   | ${"2027-07-03"}    | ${"Nayon 30 -> Nayon 29, constrained"}
    ${"2026-06-14"}    | ${{ years: 3 }}   | ${"2029-06-10"}    | ${"1391 Nayon has 29 days, constrained"}
    ${"2026-06-29"}    | ${{ months: 13 }} | ${"2027-07-18"}    | ${"a watat year has 13 months"}
    ${"2026-03-18"}    | ${{ months: 13 }} | ${"2027-04-07"}    | ${"1388 M01 1 -> 1389 M01 1"}
    ${"2026-03-18"}    | ${{ years: 1 }}   | ${"2027-04-07"}    | ${"1388 M01 1 -> 1389 M01 1"}
    ${"2026-05-30"}    | ${{ months: 1 }}  | ${"2026-06-29"}    | ${"1388 M03 15 -> M03L 15"}
    ${"2026-06-29"}    | ${{ months: 1 }}  | ${"2026-07-29"}    | ${"M03L 15 -> M04 15"}
    ${"2026-06-14"}    | ${{ days: 1 }}    | ${"2026-06-15"}    | ${"Nayon 30 + 1 day is M03L 1 in a big watat year"}
    ${"2026-06-14"}    | ${{ months: 1 }}  | ${"2026-07-14"}    | ${"Nayon 30 -> M03L 30"}
    ${"2026-07-14"}    | ${{ days: 1 }}    | ${"2026-07-15"}    | ${"M03L 30 -> M04 1"}
    ${"2029-06-10"}    | ${{ days: 1 }}    | ${"2029-06-11"}    | ${"Nayon 29 + 1 day is M03L 1 in a little watat year"}
    ${"2027-07-03"}    | ${{ days: 1 }}    | ${"2027-07-04"}    | ${"Nayon 29 + 1 day is Waso 1 in a common year"}
    ${"2024-04-16"}    | ${{ years: 1 }}   | ${"2025-04-05"}    | ${"1386 M01 8 (ME 1385) -> 1387 M01 8: the lunar year counts"}
    ${"1950-03-17"}    | ${{ days: 1 }}    | ${"1950-03-18"}    | ${"1311 M12 30 -> 1312 M01 1"}
    ${"1949-03-29"}    | ${{ years: 1 }}   | ${"1950-03-18"}    | ${"1311 M01 1 -> 1312 M01 1"}
    ${"1948-08-14"}    | ${{ years: 1 }}   | ${"1949-08-03"}    | ${"1310 M05 10 -> 1311 M05 10"}
    ${"1948-08-14"}    | ${{ years: 2 }}   | ${"1950-08-23"}    | ${"1310 M05 10 -> 1312 M05 10, across the era"}
    ${"1856-04-04"}    | ${{ days: 1 }}    | ${"1856-04-05"}    | ${"1217 M12 30 -> 1218 M01 1"}
    ${"1855-04-15"}    | ${{ years: 1 }}   | ${"1856-05-03"}    | ${"1217 M01 29 -> 1218 M01 29"}
    ${"1855-08-22"}    | ${{ years: 1 }}   | ${"1856-08-10"}    | ${"1217 M05 10 -> 1218 M05 10"}
    ${"1855-04-15"}    | ${{ days: 1 }}    | ${"1855-04-16"}    | ${"the first day, forward"}
    ${"2026-12-20"}    | ${{ months: 0 }}  | ${"2026-12-20"}    | ${"no change"}
    ${"2026-12-20"}    | ${{ days: 1 }}    | ${"2026-12-21"}    | ${"one day"}
    ${"+275760-09-12"} | ${{ days: 1 }}    | ${"+275760-09-13"} | ${"the last date itself"}
  `(
    "adds $units to $iso as $expected ($burmese)",
    ({ iso, units, expected }) => {
      expect(addDateInBurmeseCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units
    ${"2026-06-29"} | ${{ years: 1 }}
    ${"2023-07-02"} | ${{ years: 1 }}
    ${"2015-07-01"} | ${{ years: 1 }}
    ${"2026-06-14"} | ${{ years: 1 }}
    ${"2026-06-14"} | ${{ years: 3 }}
    ${"2026-06-29"} | ${{ years: 1, days: 1 }}
  `("returns '' for $units on $iso under reject", ({ iso, units }) => {
    expect(addDateInBurmeseCalendar(iso, units, { overflow: "reject" })).toBe(
      "",
    );
  });

  it.each`
    iso             | units             | expected
    ${"2026-06-29"} | ${{ years: 3 }}   | ${"2029-06-25"}
    ${"2023-07-02"} | ${{ years: 3 }}   | ${"2026-06-29"}
    ${"2026-06-29"} | ${{ months: 13 }} | ${"2027-07-18"}
    ${"2026-06-14"} | ${{ months: 1 }}  | ${"2026-07-14"}
  `(
    "keeps $units on $iso as $expected under reject, where nothing clamps",
    ({ iso, units, expected }) => {
      expect(addDateInBurmeseCalendar(iso, units, { overflow: "reject" })).toBe(
        expected,
      );
    },
  );

  it("treats an omitted, empty and explicit constrain option alike", () => {
    const clamped = addDateInBurmeseCalendar("2026-06-29", { years: 1 });
    expect(addDateInBurmeseCalendar("2026-06-29", { years: 1 }, {})).toBe(
      clamped,
    );
    expect(
      addDateInBurmeseCalendar(
        "2026-06-29",
        { years: 1 },
        { overflow: "constrain" },
      ),
    ).toBe(clamped);
  });

  it.each`
    iso                           | units                        | label
    ${"1855-04-15"}               | ${{ days: -1 }}              | ${"the day before the first date"}
    ${"1855-04-15"}               | ${{ months: -1 }}            | ${"a month before the first date"}
    ${"1855-04-14"}               | ${{ days: 1 }}               | ${"a start before the first date"}
    ${"1855-03-18"}               | ${{ days: 1 }}               | ${"1 Tagu 1217, before the range"}
    ${"+275760-09-13"}            | ${{ days: 1 }}               | ${"past the last date"}
    ${"-271821-04-19"}            | ${{ days: -1 }}              | ${"before the first ISO date"}
    ${"2026-12-20"}               | ${{ years: 1_000_000 }}      | ${"a million years"}
    ${"2026-12-20"}               | ${{ months: 4_294_967_295 }} | ${"the largest 32-bit month count"}
    ${"2026-12-20"}               | ${{}}                        | ${"no amounts"}
    ${"2026-12-20"}               | ${{ years: 1, days: -1 }}    | ${"mixed signs"}
    ${"2026-12-20"}               | ${{ hours: 1 }}              | ${"a time key"}
    ${"2026-12-20"}               | ${{ month: 1 }}              | ${"a singular key"}
    ${"2026-12-20"}               | ${{ months: 1.5 }}           | ${"a fractional amount"}
    ${"2026-12-20"}               | ${{ months: Number.NaN }}    | ${"NaN"}
    ${"2026-12-20"}               | ${{ months: Infinity }}      | ${"Infinity"}
    ${"2026-12-20"}               | ${{ months: "1" }}           | ${"a string amount"}
    ${"2026-12-20"}               | ${{ days: 1e21 }}            | ${"an amount of 1e21"}
    ${"2026-12-20"}               | ${null}                      | ${"null units"}
    ${"2024-02-30"}               | ${{ days: 1 }}               | ${"a date that does not exist"}
    ${"2024-01-07T00:00"}         | ${{ days: 1 }}               | ${"a date-time"}
    ${"2026-12-20[u-ca=burmese]"} | ${{ days: 1 }}               | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInBurmeseCalendar(iso, units as never)).toBe("");
  });

  it("returns '' for overflow x and for null options", () => {
    expect(
      addDateInBurmeseCalendar(
        "2026-12-20",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
    expect(
      addDateInBurmeseCalendar("2026-12-20", { months: 1 }, null as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInBurmeseCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
