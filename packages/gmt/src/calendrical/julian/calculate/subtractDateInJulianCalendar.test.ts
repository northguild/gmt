import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInJulianCalendar } from "./addDateInJulianCalendar";
import { subtractDateInJulianCalendar } from "./subtractDateInJulianCalendar";

// Subtract is the add of the negated duration (Temporal `subtract`).
describe("subtractDateInJulianCalendar", () => {
  it.each`
    iso             | units                                         | expected        | julian
    ${"2024-04-13"} | ${{ months: 1 }}                              | ${"2024-03-13"} | ${"J 2024-03-31 -> J 2024-02-29"}
    ${"2025-03-13"} | ${{ years: 1 }}                               | ${"2024-03-12"} | ${"J 2025-02-28 -> J 2024-02-28"}
    ${"2024-01-07"} | ${{ days: -10 }}                              | ${"2024-01-17"} | ${"a negative amount adds"}
    ${"2024-01-17"} | ${{ days: 10 }}                               | ${"2024-01-07"} | ${"10 days"}
    ${"2024-01-14"} | ${{ weeks: 1 }}                               | ${"2024-01-07"} | ${"7 days"}
    ${"2024-01-07"} | ${{ months: 0 }}                              | ${"2024-01-07"} | ${"no change"}
    ${"2024-01-07"} | ${{ months: 12 }}                             | ${"2023-01-07"} | ${"J 2023-12-25 -> J 2022-12-25"}
    ${"2025-02-15"} | ${{ years: 1, months: 1, weeks: 1, days: 1 }} | ${"2024-01-07"} | ${"J 2025-02-02 -> J 2024-01-02 -> -8 days"}
  `(
    "subtracts $units from $iso as $expected ($julian)",
    ({ iso, units, expected }) => {
      expect(subtractDateInJulianCalendar(iso, units)).toBe(expected);
    },
  );

  it("reverses an add that needs no clamping", () => {
    expect(
      subtractDateInJulianCalendar(
        addDateInJulianCalendar("2024-03-13", { years: 4 }),
        { years: 4 },
      ),
    ).toBe("2024-03-13");
  });

  it("treats an omitted and an explicit constrain option alike", () => {
    expect(
      subtractDateInJulianCalendar(
        "2024-04-13",
        { months: 1 },
        { overflow: "constrain" },
      ),
    ).toBe(subtractDateInJulianCalendar("2024-04-13", { months: 1 }));
  });

  it("accepts overflow reject when the day exists", () => {
    expect(
      subtractDateInJulianCalendar(
        "2028-03-13",
        { years: 4 },
        { overflow: "reject" },
      ),
    ).toBe("2024-03-13");
  });

  it("rejects a clamped day under overflow reject", () => {
    expect(
      subtractDateInJulianCalendar(
        "2024-04-13",
        { months: 1 },
        { overflow: "reject" },
      ),
    ).toBe("");
  });

  it.each`
    iso                   | units                       | label
    ${"-271821-04-19"}    | ${{ days: 1 }}              | ${"one day before the first date"}
    ${"1970-01-01"}       | ${{ days: -100000001 }}     | ${"a negative amount past the last date"}
    ${"2024-01-07"}       | ${{ years: 600000 }}        | ${"years beyond the date range"}
    ${"2024-01-07"}       | ${{ months: 1.5 }}          | ${"a fractional amount"}
    ${"2024-01-07"}       | ${{ years: 1, months: -1 }} | ${"mixed signs"}
    ${"2024-01-07"}       | ${{ hours: 1 }}             | ${"a time key"}
    ${"2024-01-07"}       | ${{}}                       | ${"no amounts"}
    ${"2024-02-30"}       | ${{ days: 1 }}              | ${"a date that does not exist"}
    ${"2024-01-07T00:00"} | ${{ days: 1 }}              | ${"a date-time"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInJulianCalendar(iso, units)).toBe("");
  });

  it.each`
    options
    ${{ overflow: "balance" }}
    ${{ overflow: null }}
    ${null}
  `("returns '' for options $options", ({ options }) => {
    expect(
      subtractDateInJulianCalendar("2024-01-07", { days: 1 }, options),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInJulianCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
