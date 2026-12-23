import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInMongolianCalendar } from "./addDateInMongolianCalendar";

describe("addDateInMongolianCalendar", () => {
  it.each`
    iso                | units            | expected           | rejected           | why
    ${"2024-02-10"}    | ${{ years: 1 }}  | ${"2025-03-01"}    | ${""}              | ${"2025 M01 skips 1: the first day, 2"}
    ${"2024-12-31"}    | ${{ months: 1 }} | ${"2025-01-30"}    | ${"2025-01-30"}    | ${"M12L 1 to M12 1"}
    ${"2024-12-31"}    | ${{ years: 1 }}  | ${"2026-01-19"}    | ${""}              | ${"2025 has no M12L: M12"}
    ${"2025-02-22"}    | ${{ years: 1 }}  | ${"2026-02-11"}    | ${"2026-02-11"}    | ${"a second 24 stays second"}
    ${"2006-01-30"}    | ${{ years: 1 }}  | ${"2007-02-18"}    | ${""}              | ${"M01L to M01 of a year without M01L"}
    ${"2006-01-30"}    | ${{ months: 1 }} | ${"2006-03-01"}    | ${""}              | ${"M01 of 2006 skips 1"}
    ${"2005-02-09"}    | ${{ years: 1 }}  | ${"2006-03-01"}    | ${""}              | ${"M01 is the second month of 2006"}
    ${"1747-02-10"}    | ${{ months: 1 }} | ${"1747-03-12"}    | ${"1747-03-12"}    | ${"from the first date"}
    ${"+275760-08-15"} | ${{ months: 1 }} | ${"+275760-09-13"} | ${"+275760-09-13"} | ${"onto the last date by a month"}
    ${"+275760-09-12"} | ${{ days: 1 }}   | ${"+275760-09-13"} | ${"+275760-09-13"} | ${"onto the last date by a day"}
  `(
    "adds $units to $iso as $expected ($why)",
    ({ iso, units, expected, rejected }) => {
      expect(addDateInMongolianCalendar(iso, units)).toBe(expected);
      expect(addDateInMongolianCalendar(iso, units, {})).toBe(expected);
      expect(
        addDateInMongolianCalendar(iso, units, { overflow: "constrain" }),
      ).toBe(expected);
      expect(
        addDateInMongolianCalendar(iso, units, { overflow: "reject" }),
      ).toBe(rejected);
    },
  );

  it("never reverses the order of two dates for a fixed number of months", () => {
    const problems: string[] = [];
    const start = epochDayOf(2024, 1, 1);
    for (const months of [-13, -1, 1, 12]) {
      let previous = "";
      for (let day = start; day < start + 800; day++) {
        const result = addDateInMongolianCalendar(isoDateString(day), {
          months,
        });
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
    ${"1747-02-10"}               | ${{ days: -1 }}              | ${"the day before the first date"}
    ${"1747-02-10"}               | ${{ months: -1 }}            | ${"a month before the first date"}
    ${"1747-02-09"}               | ${{ days: 1 }}               | ${"a start before the first date"}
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
    expect(addDateInMongolianCalendar(iso, units as never)).toBe("");
  });

  it("returns '' for overflow x and for null options", () => {
    expect(
      addDateInMongolianCalendar(
        "2025-03-01",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
    expect(
      addDateInMongolianCalendar("2025-03-01", { months: 1 }, null as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInMongolianCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
