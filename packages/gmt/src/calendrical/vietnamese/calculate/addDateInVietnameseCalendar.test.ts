import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInVietnameseCalendar } from "./addDateInVietnameseCalendar";

describe("addDateInVietnameseCalendar", () => {
  it.each`
    iso             | units                                         | expected        | vietnamese
    ${"1985-03-21"} | ${{ years: 1 }}                               | ${"1986-03-10"} | ${"1985 M02L 1 -> 1986 M02 1, constrained"}
    ${"1985-03-21"} | ${{ years: 19 }}                              | ${"2004-03-21"} | ${"2004 has M02L as well"}
    ${"1985-03-21"} | ${{ months: 1 }}                              | ${"1985-04-20"} | ${"M02L -> M03"}
    ${"1985-02-20"} | ${{ months: 1 }}                              | ${"1985-03-21"} | ${"M02 -> M02L"}
    ${"1985-04-19"} | ${{ months: 1 }}                              | ${"1985-05-19"} | ${"M02L 30 -> M03 30"}
    ${"1985-01-21"} | ${{ years: 1 }}                               | ${"1986-02-09"} | ${"1985 M01 1 -> 1986 M01 1"}
    ${"1985-01-21"} | ${{ months: 12 }}                             | ${"1986-01-10"} | ${"a leap year has 13 months"}
    ${"1985-01-21"} | ${{ months: 13 }}                             | ${"1986-02-09"} | ${"13 months is one leap year"}
    ${"2025-07-25"} | ${{ years: 1 }}                               | ${"2026-07-14"} | ${"2025 M06L 1 -> 2026 M06 1, constrained"}
    ${"2025-07-25"} | ${{ years: 11 }}                              | ${"2036-07-23"} | ${"2036 has M06L as well"}
    ${"2025-07-25"} | ${{ years: 1, months: 1 }}                    | ${"2026-08-13"} | ${"constrained, then a month"}
    ${"2025-07-25"} | ${{ years: 1, days: 1 }}                      | ${"2026-07-15"} | ${"constrained, then a day"}
    ${"2025-07-24"} | ${{ months: 1 }}                              | ${"2025-08-22"} | ${"2025 M06 30 -> M06L, clamped to 29"}
    ${"2023-03-21"} | ${{ months: 1 }}                              | ${"2023-04-19"} | ${"2023 M02 30 -> M02L 29, clamped"}
    ${"2020-05-23"} | ${{ years: 1 }}                               | ${"2021-05-12"} | ${"2020 M04L 1 -> 2021 M04 1, constrained (polyfill chinese)"}
    ${"2020-05-23"} | ${{ months: 1 }}                              | ${"2020-06-21"} | ${"M04L -> M05 (polyfill chinese)"}
    ${"2024-02-10"} | ${{ years: 1 }}                               | ${"2025-01-29"} | ${"2024 M01 1 -> 2025 M01 1 (polyfill chinese)"}
    ${"2024-02-10"} | ${{ months: 12 }}                             | ${"2025-01-29"} | ${"12 months from a common year's New Year (polyfill chinese)"}
    ${"1967-12-30"} | ${{ days: 1 }}                                | ${"1967-12-31"} | ${"first table day"}
    ${"1967-12-31"} | ${{ months: 1 }}                              | ${"1968-01-29"} | ${"across the change of offset"}
    ${"2026-12-20"} | ${{ years: 1, months: 2, weeks: 3, days: 4 }} | ${"2028-03-02"} | ${"every unit"}
    ${"2026-12-20"} | ${{ months: 0 }}                              | ${"2026-12-20"} | ${"no change"}
    ${"2026-12-20"} | ${{ days: 1 }}                                | ${"2026-12-21"} | ${"one day"}
    ${"2026-12-20"} | ${{ months: 1 }}                              | ${"2027-01-19"} | ${"one month"}
    ${"2026-12-20"} | ${{ years: 1 }}                               | ${"2027-12-09"} | ${"one year"}
    ${"2102-12-10"} | ${{ months: 1 }}                              | ${"2103-01-09"} | ${"2102 M11 1 -> M12 1"}
    ${"2103-02-05"} | ${{ days: 1 }}                                | ${"2103-02-06"} | ${"onto the last date"}
  `(
    "adds $units to $iso as $expected ($vietnamese)",
    ({ iso, units, expected }) => {
      expect(addDateInVietnameseCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units
    ${"1985-03-21"} | ${{ years: 1 }}
    ${"2025-07-25"} | ${{ years: 1 }}
    ${"2025-07-25"} | ${{ years: 1, months: 1 }}
    ${"2025-07-25"} | ${{ years: 1, days: 1 }}
    ${"2025-07-24"} | ${{ months: 1 }}
    ${"2023-03-21"} | ${{ months: 1 }}
    ${"2020-05-23"} | ${{ years: 1 }}
  `("returns '' for $units on $iso under reject", ({ iso, units }) => {
    expect(
      addDateInVietnameseCalendar(iso, units, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    iso             | units            | expected
    ${"1985-03-21"} | ${{ months: 1 }} | ${"1985-04-20"}
    ${"2025-07-25"} | ${{ years: 11 }} | ${"2036-07-23"}
  `(
    "keeps $units on $iso as $expected under reject, where nothing clamps",
    ({ iso, units, expected }) => {
      expect(
        addDateInVietnameseCalendar(iso, units, { overflow: "reject" }),
      ).toBe(expected);
    },
  );

  it("treats an omitted, empty and explicit constrain option alike", () => {
    const clamped = addDateInVietnameseCalendar("1985-03-21", { years: 1 });
    expect(addDateInVietnameseCalendar("1985-03-21", { years: 1 }, {})).toBe(
      clamped,
    );
    expect(
      addDateInVietnameseCalendar(
        "1985-03-21",
        { years: 1 },
        { overflow: "constrain" },
      ),
    ).toBe(clamped);
  });

  it.each`
    iso                           | units                        | label
    ${"2103-02-06"}               | ${{ days: 1 }}               | ${"past the last date"}
    ${"2103-01-09"}               | ${{ months: 1 }}             | ${"a month past the last"}
    ${"2102-02-17"}               | ${{ years: 1 }}              | ${"a year past the last, constrained"}
    ${"2103-02-07"}               | ${{ days: -1 }}              | ${"a start after the table, adding back into it"}
    ${"1900-01-31"}               | ${{ days: -1 }}              | ${"before the first date"}
    ${"1900-01-31"}               | ${{ months: -1 }}            | ${"a month before the first"}
    ${"1901-02-19"}               | ${{ years: -2 }}             | ${"a year before the first"}
    ${"1900-01-30"}               | ${{ days: 1 }}               | ${"a start before the table, adding into it"}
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
    ${"2026-12-20[u-ca=chinese]"} | ${{ days: 1 }}               | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInVietnameseCalendar(iso, units as never)).toBe("");
  });

  it("returns '' for overflow clamp and for null options", () => {
    expect(
      addDateInVietnameseCalendar(
        "2026-12-20",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
    expect(
      addDateInVietnameseCalendar("2026-12-20", { months: 1 }, null as never),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInVietnameseCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
