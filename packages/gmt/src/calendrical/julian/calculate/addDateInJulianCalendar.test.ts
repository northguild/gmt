import { describe, expect, it } from "vitest";
import { addDate } from "../../../plain/calculate/addDate";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInJulianCalendar } from "./addDateInJulianCalendar";

// Expected values are derived by hand from Intl era/monthCode §4.1.18: read the Julian fields of the
// ISO date, add the years (month kept), then the months, regulate the day once, then 7 * weeks + days.
describe("addDateInJulianCalendar", () => {
  it.each`
    iso             | units                                         | expected           | julian
    ${"1900-02-12"} | ${{ months: 1 }}                              | ${"1900-03-13"}    | ${"J 1900-01-31 -> J 1900-02-29"}
    ${"2023-02-13"} | ${{ months: 1 }}                              | ${"2023-03-13"}    | ${"J 2023-01-31 -> J 2023-02-28"}
    ${"2024-03-13"} | ${{ years: 1 }}                               | ${"2025-03-13"}    | ${"J 2024-02-29 -> J 2025-02-28"}
    ${"2024-03-13"} | ${{ years: 4 }}                               | ${"2028-03-13"}    | ${"J 2024-02-29 -> J 2028-02-29"}
    ${"2024-02-13"} | ${{ years: 1, months: 1 }}                    | ${"2025-03-13"}    | ${"J 2024-01-31 -> J 2025-02-28"}
    ${"2023-12-13"} | ${{ months: 3 }}                              | ${"2024-03-13"}    | ${"J 2023-11-30 -> J 2024-02-29"}
    ${"2024-04-13"} | ${{ months: -1 }}                             | ${"2024-03-13"}    | ${"J 2024-03-31 -> J 2024-02-29"}
    ${"2024-01-07"} | ${{ years: 1 }}                               | ${"2025-01-07"}    | ${"J 2023-12-25 -> J 2024-12-25"}
    ${"2024-01-07"} | ${{ weeks: 1 }}                               | ${"2024-01-14"}    | ${"7 days"}
    ${"2024-01-07"} | ${{ days: 10 }}                               | ${"2024-01-17"}    | ${"10 days"}
    ${"1582-10-14"} | ${{ days: 1 }}                                | ${"1582-10-15"}    | ${"J 1582-10-04 -> J 1582-10-05"}
    ${"0000-02-28"} | ${{ days: -1 }}                               | ${"0000-02-27"}    | ${"J 0-03-01 -> J 0-02-29"}
    ${"2024-01-07"} | ${{ months: 0 }}                              | ${"2024-01-07"}    | ${"no change"}
    ${"2024-01-07"} | ${{ years: 1, months: 1, weeks: 1, days: 1 }} | ${"2025-02-15"}    | ${"J 2023-12-25 -> J 2025-01-25 -> +8 days"}
    ${"2024-01-07"} | ${{ months: 13 }}                             | ${"2025-02-07"}    | ${"J 2023-12-25 -> J 2025-01-25"}
    ${"2024-01-07"} | ${{ years: 0, days: 0 }}                      | ${"2024-01-07"}    | ${"zero amounts"}
    ${"2024-01-07"} | ${{ weeks: -2 }}                              | ${"2023-12-24"}    | ${"14 days back"}
    ${"1970-01-01"} | ${{ days: 100000000 }}                        | ${"+275760-09-13"} | ${"the last date"}
  `(
    "adds $units to $iso as $expected ($julian)",
    ({ iso, units, expected }) => {
      expect(addDateInJulianCalendar(iso, units)).toBe(expected);
    },
  );

  it("differs from addDate, which counts in the ISO calendar", () => {
    expect(addDate("1900-02-12", { months: 1 })).toBe("1900-03-12");
    expect(addDateInJulianCalendar("1900-02-12", { months: 1 })).toBe(
      "1900-03-13",
    );
  });

  it.each`
    iso             | units
    ${"2023-02-13"} | ${{ months: 1 }}
    ${"2024-03-13"} | ${{ years: 1 }}
  `(
    "rejects $units from $iso under overflow reject (the day is clamped)",
    ({ iso, units }) => {
      expect(addDateInJulianCalendar(iso, units, { overflow: "reject" })).toBe(
        "",
      );
    },
  );

  it("treats an omitted, empty and explicit constrain option alike", () => {
    const clamped = addDateInJulianCalendar("2023-02-13", { months: 1 });

    expect(clamped).toBe("2023-03-13");
    expect(addDateInJulianCalendar("2023-02-13", { months: 1 }, {})).toBe(
      clamped,
    );
    expect(
      addDateInJulianCalendar(
        "2023-02-13",
        { months: 1 },
        { overflow: "constrain" },
      ),
    ).toBe(clamped);
    expect(
      addDateInJulianCalendar(
        "2023-02-13",
        { months: 1 },
        { overflow: undefined },
      ),
    ).toBe(clamped);
  });

  it("accepts overflow reject when the day exists", () => {
    expect(
      addDateInJulianCalendar(
        "2024-03-13",
        { years: 4 },
        { overflow: "reject" },
      ),
    ).toBe("2028-03-13");
  });

  it.each`
    iso                   | units                       | label
    ${"1970-01-01"}       | ${{ days: 100000001 }}      | ${"one day past the last date"}
    ${"-271821-04-19"}    | ${{ days: -1 }}             | ${"one day before the first date"}
    ${"+275760-09-13"}    | ${{ months: 1 }}            | ${"a month past the last date"}
    ${"2024-01-07"}       | ${{ years: 2 ** 32 }}       | ${"years beyond Duration limits"}
    ${"2024-01-07"}       | ${{ years: 600000 }}        | ${"years beyond the date range"}
    ${"2024-01-07"}       | ${{ months: 1.5 }}          | ${"a fractional amount"}
    ${"2024-01-07"}       | ${{ years: 1, months: -1 }} | ${"mixed signs"}
    ${"2024-01-07"}       | ${{ month: 1 }}             | ${"a singular key"}
    ${"2024-01-07"}       | ${{ hours: 1 }}             | ${"a time key"}
    ${"2024-01-07"}       | ${{}}                       | ${"no amounts"}
    ${"2024-02-30"}       | ${{ days: 1 }}              | ${"a date that does not exist"}
    ${"2024-01-07T00:00"} | ${{ days: 1 }}              | ${"a date-time"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInJulianCalendar(iso, units)).toBe("");
  });

  it.each`
    options
    ${{ overflow: "balance" }}
    ${{ overflow: null }}
    ${null}
  `("returns '' for options $options", ({ options }) => {
    expect(addDateInJulianCalendar("2024-01-07", { days: 1 }, options)).toBe(
      "",
    );
  });

  it("returns '' for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(addDateInJulianCalendar(make() as string, { days: 1 }), kind).toBe(
        "",
      );
    }
  });

  it("returns '' for units that are not an object", () => {
    expect(addDateInJulianCalendar("2024-01-07", null as never)).toBe("");
  });
});
