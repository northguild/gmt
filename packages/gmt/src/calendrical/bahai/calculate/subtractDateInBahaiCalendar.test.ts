import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInBahaiCalendar } from "./addDateInBahaiCalendar";
import { subtractDateInBahaiCalendar } from "./subtractDateInBahaiCalendar";

describe("subtractDateInBahaiCalendar", () => {
  it.each`
    iso             | units                               | expected        | bahai
    ${"2026-12-20"} | ${{ months: 1 }}                    | ${"2026-12-01"} | ${"183 M15 9 -> M14 9"}
    ${"2026-12-20"} | ${{ years: 1 }}                     | ${"2025-12-19"} | ${"182 M15 9"}
    ${"2026-12-20"} | ${{ months: 20 }}                   | ${"2025-12-19"} | ${"a year is 20 months"}
    ${"2026-12-20"} | ${{ years: 1, months: 1, days: 1 }} | ${"2025-11-29"} | ${"182 M14 8"}
    ${"2016-02-25"} | ${{ days: 1 }}                      | ${"2016-02-24"} | ${"one day"}
    ${"2016-02-25"} | ${{ months: 1 }}                    | ${"2016-02-06"} | ${"M18 19 -> M17 19"}
    ${"2018-02-24"} | ${{ months: 1 }}                    | ${"2018-02-05"} | ${"M18 19 -> M17 19"}
    ${"2016-02-08"} | ${{ months: 1 }}                    | ${"2016-01-20"} | ${"M18 2 -> M17 2"}
    ${"2016-02-29"} | ${{ months: 1 }}                    | ${"2016-02-10"} | ${"M18L 4 -> M18 4"}
    ${"2016-02-29"} | ${{ days: 1 }}                      | ${"2016-02-28"} | ${"M18L 4 -> M18L 3"}
    ${"2016-02-26"} | ${{ weeks: 1 }}                     | ${"2016-02-19"} | ${"7 days"}
    ${"2018-03-01"} | ${{ months: 1 }}                    | ${"2018-02-10"} | ${"M18L 5 -> M18 5"}
    ${"2018-03-01"} | ${{ years: 1 }}                     | ${"2017-02-28"} | ${"173 M18L 5 -> 4, clamped"}
    ${"2016-03-19"} | ${{ months: 1 }}                    | ${"2016-02-29"} | ${"M19 19 -> M18L 19, clamped to 4"}
    ${"2018-03-20"} | ${{ years: 1 }}                     | ${"2017-03-19"} | ${"173 M19 19"}
    ${"2026-12-20"} | ${{ days: -1 }}                     | ${"2026-12-21"} | ${"a negative amount adds"}
  `(
    "subtracts $units from $iso as $expected ($bahai)",
    ({ iso, units, expected }) => {
      expect(subtractDateInBahaiCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units
    ${"2016-03-19"} | ${{ months: 1 }}
    ${"2018-03-01"} | ${{ years: 1 }}
  `("returns '' for $units on $iso under reject", ({ iso, units }) => {
    expect(
      subtractDateInBahaiCalendar(iso, units, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    iso             | units
    ${"2016-02-25"} | ${{ months: 1 }}
    ${"2018-02-24"} | ${{ months: 1 }}
    ${"2016-02-29"} | ${{ months: 1 }}
    ${"2018-03-01"} | ${{ months: 1 }}
    ${"2018-03-20"} | ${{ years: 1 }}
    ${"2026-12-20"} | ${{ years: 1, months: 1, days: 1 }}
  `(
    "keeps $units off $iso under reject when no clamp is needed",
    ({ iso, units }) => {
      const expected = subtractDateInBahaiCalendar(iso, units);

      expect(expected).not.toBe("");
      expect(
        subtractDateInBahaiCalendar(iso, units, { overflow: "reject" }),
      ).toBe(expected);
    },
  );

  it.each`
    iso             | units            | expected
    ${"2205-03-20"} | ${{ days: 1 }}   | ${"2205-03-19"}
    ${"2205-03-20"} | ${{ years: 1 }}  | ${"2204-03-20"}
    ${"2205-03-01"} | ${{ months: 1 }} | ${"2205-02-10"}
    ${"2204-03-21"} | ${{ weeks: 60 }} | ${"2203-01-26"}
  `(
    "subtracts $units from $iso as $expected near the end of the range",
    ({ iso, units, expected }) => {
      expect(subtractDateInBahaiCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units                     | label
    ${"2015-03-21"} | ${{ days: 1 }}            | ${"before the first date"}
    ${"2015-03-21"} | ${{ years: 189 }}         | ${"189 years before the first date"}
    ${"2018-03-01"} | ${{ years: 4 }}           | ${"170 BE"}
    ${"2014-06-01"} | ${{ days: 0 }}            | ${"an input outside the range"}
    ${"2026-12-20"} | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-20"} | ${{ hours: 1 }}           | ${"a time key"}
    ${"2024-02-30"} | ${{ days: 1 }}            | ${"a date that does not exist"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInBahaiCalendar(iso, units)).toBe("");
  });

  it("returns '' for an unknown overflow and for options that are not an object", () => {
    expect(
      subtractDateInBahaiCalendar(
        "2026-12-20",
        { months: 1 },
        { overflow: "clamp" as never },
      ),
    ).toBe("");
    expect(
      subtractDateInBahaiCalendar("2026-12-20", { months: 1 }, 1 as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInBahaiCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });

  it("equals add of the negated amounts over 300 seeded cases", () => {
    let state = 99;
    let checked = 0;
    const next = (n: number): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

      return (state >>> 8) % n;
    };
    for (let i = 0; i < 300; i++) {
      const iso = `${String(2020 + next(180)).padStart(4, "0")}-${String(1 + next(12)).padStart(2, "0")}-${String(1 + next(28)).padStart(2, "0")}`;
      const units = { months: next(40), days: next(100) };
      const result = subtractDateInBahaiCalendar(iso, units);
      expect(result).toBe(
        addDateInBahaiCalendar(iso, {
          months: -units.months,
          days: -units.days,
        }),
      );
      if (result !== "") {
        checked++;
      }
    }
    // Both sides giving "" would pass vacuously; the dates sit well inside 2015 to 2205.
    expect(checked).toBeGreaterThan(250);
  });
});
