import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInBahaiCalendar } from "./addDateInBahaiCalendar";

describe("addDateInBahaiCalendar", () => {
  it.each`
    iso             | units                               | expected        | bahai
    ${"2026-12-20"} | ${{ months: 1 }}                    | ${"2027-01-08"} | ${"183 M15 9 -> M16 9"}
    ${"2026-12-20"} | ${{ years: 1 }}                     | ${"2027-12-20"} | ${"183 M15 9 -> 184 M15 9"}
    ${"2026-12-20"} | ${{ months: 20 }}                   | ${"2027-12-20"} | ${"a year is 20 months"}
    ${"2026-12-20"} | ${{ years: 1, months: 1, days: 1 }} | ${"2028-01-09"} | ${"184 M16 10"}
    ${"2016-02-25"} | ${{ days: 1 }}                      | ${"2016-02-26"} | ${"M18 19 -> M18L 1"}
    ${"2016-02-25"} | ${{ months: 1 }}                    | ${"2016-02-29"} | ${"M18 19 -> M18L 4, clamped"}
    ${"2018-02-24"} | ${{ months: 1 }}                    | ${"2018-03-01"} | ${"M18 19 -> M18L 5, clamped"}
    ${"2016-02-08"} | ${{ months: 1 }}                    | ${"2016-02-27"} | ${"M18 2 -> M18L 2"}
    ${"2016-02-29"} | ${{ months: 1 }}                    | ${"2016-03-04"} | ${"M18L 4 -> M19 4"}
    ${"2016-02-29"} | ${{ days: 1 }}                      | ${"2016-03-01"} | ${"M18L 4 -> M19 1"}
    ${"2016-02-26"} | ${{ weeks: 1 }}                     | ${"2016-03-04"} | ${"7 days through Ayyám-i-Há"}
    ${"2018-03-01"} | ${{ months: 1 }}                    | ${"2018-03-06"} | ${"M18L 5 -> M19 5"}
    ${"2018-03-01"} | ${{ years: 1 }}                     | ${"2019-03-01"} | ${"174 M18L 5 -> 175 M18L 4, clamped"}
    ${"2018-03-01"} | ${{ years: 4 }}                     | ${"2022-03-01"} | ${"178 M18L 5"}
    ${"2016-03-19"} | ${{ months: 1 }}                    | ${"2016-04-07"} | ${"M19 19 -> 173 M01 19"}
    ${"2018-03-20"} | ${{ years: 1 }}                     | ${"2019-03-20"} | ${"175 M19 19"}
    ${"2026-12-20"} | ${{ months: 0 }}                    | ${"2026-12-20"} | ${"no change"}
  `("adds $units to $iso as $expected ($bahai)", ({ iso, units, expected }) => {
    expect(addDateInBahaiCalendar(iso, units)).toBe(expected);
  });

  it.each`
    iso             | units
    ${"2016-02-25"} | ${{ months: 1 }}
    ${"2018-02-24"} | ${{ months: 1 }}
    ${"2018-03-01"} | ${{ years: 1 }}
  `("returns '' for $units on $iso under reject", ({ iso, units }) => {
    expect(addDateInBahaiCalendar(iso, units, { overflow: "reject" })).toBe("");
  });

  it.each`
    iso             | units
    ${"2026-12-20"} | ${{ months: 1 }}
    ${"2016-02-08"} | ${{ months: 1 }}
    ${"2018-03-01"} | ${{ years: 4 }}
    ${"2018-03-20"} | ${{ years: 1 }}
    ${"2016-02-29"} | ${{ months: 1 }}
    ${"2018-03-01"} | ${{ months: 1 }}
    ${"2016-03-19"} | ${{ months: 1 }}
  `(
    "keeps $units on $iso under reject when no clamp is needed",
    ({ iso, units }) => {
      const expected = addDateInBahaiCalendar(iso, units);

      expect(expected).not.toBe("");
      expect(addDateInBahaiCalendar(iso, units, { overflow: "reject" })).toBe(
        expected,
      );
    },
  );

  it("treats an omitted, empty and explicit constrain option alike", () => {
    const clamped = addDateInBahaiCalendar("2016-02-25", { months: 1 });
    expect(addDateInBahaiCalendar("2016-02-25", { months: 1 }, {})).toBe(
      clamped,
    );
    expect(
      addDateInBahaiCalendar(
        "2016-02-25",
        { months: 1 },
        { overflow: "constrain" },
      ),
    ).toBe(clamped);
  });

  it.each`
    iso             | units             | expected
    ${"2205-03-01"} | ${{ months: 1 }}  | ${"2205-03-05"}
    ${"2015-03-21"} | ${{ days: 1 }}    | ${"2015-03-22"}
    ${"2015-03-21"} | ${{ years: 189 }} | ${"2204-03-21"}
  `(
    "adds $units to $iso as $expected at a range end",
    ({ iso, units, expected }) => {
      expect(addDateInBahaiCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units                     | label
    ${"2205-03-20"} | ${{ days: 1 }}            | ${"past the last date"}
    ${"2205-03-20"} | ${{ years: 1 }}           | ${"a year past the last date"}
    ${"2204-03-21"} | ${{ weeks: 60 }}          | ${"60 weeks past the last date"}
    ${"2014-06-01"} | ${{ days: 0 }}            | ${"an input before the range, even with no change"}
    ${"2205-03-21"} | ${{ days: 0 }}            | ${"an input after the range, even with no change"}
    ${"2026-12-20"} | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-20"} | ${{ hours: 1 }}           | ${"a time key"}
    ${"2026-12-20"} | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2026-12-20"} | ${{ month: 1 }}           | ${"a singular key"}
    ${"2024-02-30"} | ${{ days: 1 }}            | ${"a date that does not exist"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInBahaiCalendar(iso, units)).toBe("");
  });

  it("returns '' for an unknown overflow and for options that are not an object", () => {
    expect(
      addDateInBahaiCalendar(
        "2026-12-20",
        { months: 1 },
        { overflow: "clamp" as never },
      ),
    ).toBe("");
    expect(
      addDateInBahaiCalendar("2026-12-20", { months: 1 }, "reject" as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(addDateInBahaiCalendar(make() as string, { days: 1 }), kind).toBe(
        "",
      );
    }
  });
});
