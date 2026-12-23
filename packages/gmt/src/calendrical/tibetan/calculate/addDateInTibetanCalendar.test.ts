import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInTibetanCalendar } from "./addDateInTibetanCalendar";

describe("addDateInTibetanCalendar", () => {
  it.each`
    iso                | units            | expected           | rejected           | why
    ${"2025-02-28"}    | ${{ years: 1 }}  | ${"2026-02-18"}    | ${"2026-02-18"}    | ${"2025 M01 1 to 2026 M01 1"}
    ${"2024-02-13"}    | ${{ months: 1 }} | ${"2024-03-13"}    | ${""}              | ${"M02 skips 4: the day before, 3"}
    ${"2024-02-23"}    | ${{ months: 1 }} | ${"2024-03-23"}    | ${"2024-03-23"}    | ${"M02 repeats 14: the first"}
    ${"2024-03-24"}    | ${{ months: 1 }} | ${"2024-04-22"}    | ${""}              | ${"a second 14 into a month with one 14"}
    ${"2024-12-01"}    | ${{ years: 1 }}  | ${"2025-11-20"}    | ${"2025-11-20"}    | ${"a second 30 stays second"}
    ${"2025-11-20"}    | ${{ years: 1 }}  | ${"2026-11-09"}    | ${""}              | ${"2026 M09 has one 30"}
    ${"2024-07-06"}    | ${{ months: 1 }} | ${"2024-08-05"}    | ${"2024-08-05"}    | ${"M06L 1 to M06 1"}
    ${"2024-07-06"}    | ${{ years: 1 }}  | ${"2025-07-25"}    | ${""}              | ${"2025 has no M06L: M06"}
    ${"2026-09-12"}    | ${{ years: 1 }}  | ${"2027-10-01"}    | ${""}              | ${"2027 M08 skips 1: the first day, 2"}
    ${"2000-02-06"}    | ${{ years: 1 }}  | ${"2001-02-24"}    | ${""}              | ${"M01L to M01 of a year without M01L"}
    ${"2000-02-06"}    | ${{ months: 1 }} | ${"2000-03-07"}    | ${"2000-03-07"}    | ${"from the leap month that opens 2000"}
    ${"1999-02-17"}    | ${{ years: 1 }}  | ${"2000-03-07"}    | ${"2000-03-07"}    | ${"M01 is the second month of 2000"}
    ${"2000-03-06"}    | ${{ months: 1 }} | ${"2000-04-04"}    | ${""}              | ${"a second 30 at the end of M01L"}
    ${"1447-01-26"}    | ${{ months: 1 }} | ${"1447-02-25"}    | ${"1447-02-25"}    | ${"from the first date"}
    ${"+275760-08-15"} | ${{ months: 1 }} | ${"+275760-09-13"} | ${"+275760-09-13"} | ${"M06L 6 to the last date"}
    ${"+275760-09-12"} | ${{ days: 1 }}   | ${"+275760-09-13"} | ${"+275760-09-13"} | ${"onto the last date"}
  `(
    "adds $units to $iso as $expected ($why)",
    ({ iso, units, expected, rejected }) => {
      expect(addDateInTibetanCalendar(iso, units)).toBe(expected);
      expect(addDateInTibetanCalendar(iso, units, {})).toBe(expected);
      expect(
        addDateInTibetanCalendar(iso, units, { overflow: "constrain" }),
      ).toBe(expected);
      expect(addDateInTibetanCalendar(iso, units, { overflow: "reject" })).toBe(
        rejected,
      );
    },
  );

  it("never reverses the order of two dates for a fixed number of months", () => {
    const problems: string[] = [];
    const start = epochDayOf(2024, 1, 1);
    for (const months of [-13, -1, 1, 12]) {
      let previous = "";
      for (let day = start; day < start + 800; day++) {
        const result = addDateInTibetanCalendar(isoDateString(day), { months });
        if (result === "" || result < previous) {
          problems.push(`${isoDateString(day)} ${months}`);
        }
        previous = result;
      }
    }
    expect(problems).toEqual([]);
  });

  it.each`
    iso                           | units                        | label
    ${"1447-01-26"}               | ${{ days: -1 }}              | ${"the day before the first date"}
    ${"1447-01-26"}               | ${{ months: -1 }}            | ${"a month before the first date"}
    ${"1447-01-25"}               | ${{ days: 1 }}               | ${"a start before the first date"}
    ${"+275760-09-13"}            | ${{ days: 1 }}               | ${"past the last date"}
    ${"2025-03-01"}               | ${{ years: 1000000 }}        | ${"a million years"}
    ${"2025-03-01"}               | ${{ years: -1000000 }}       | ${"a million years the other way"}
    ${"2025-03-01"}               | ${{ years: 4_294_967_295 }}  | ${"the largest year count"}
    ${"2025-03-01"}               | ${{ months: 4_294_967_295 }} | ${"the largest month count"}
    ${"2025-03-01"}               | ${{ weeks: 4_294_967_295 }}  | ${"the largest week count"}
    ${"2025-03-01"}               | ${{ days: 1e21 }}            | ${"an amount of 1e21"}
    ${"2025-03-01"}               | ${{}}                        | ${"no amounts"}
    ${"2025-03-01"}               | ${{ years: 1, days: -1 }}    | ${"mixed signs"}
    ${"2025-03-01"}               | ${{ hours: 1 }}              | ${"a time key"}
    ${"2025-03-01"}               | ${{ month: 1 }}              | ${"a singular key"}
    ${"2025-03-01"}               | ${{ months: 1.5 }}           | ${"a fractional amount"}
    ${"2025-03-01"}               | ${{ months: Number.NaN }}    | ${"NaN"}
    ${"2025-03-01"}               | ${{ months: Infinity }}      | ${"Infinity"}
    ${"2025-03-01"}               | ${{ months: "1" }}           | ${"a string amount"}
    ${"2024-02-30"}               | ${{ days: 1 }}               | ${"a date that does not exist"}
    ${"2024-01-07T00:00"}         | ${{ days: 1 }}               | ${"a date-time"}
    ${"2025-03-01[u-ca=iso8601]"} | ${{ days: 1 }}               | ${"an annotation"}
    ${"2025-03-01"}               | ${null}                      | ${"null units"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInTibetanCalendar(iso, units as never)).toBe("");
  });

  it("returns '' for overflow x and for null options", () => {
    expect(
      addDateInTibetanCalendar(
        "2025-03-01",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
    expect(
      addDateInTibetanCalendar("2025-03-01", { months: 1 }, null as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInTibetanCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
