import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInJapaneseLunisolarCalendar } from "./addDateInJapaneseLunisolarCalendar";

const RESOLUTIONS = ["leap-month-11", "leap-month-7", "leap-month-1"] as const;

const INVALID_RESOLUTIONS: [string, unknown][] = [
  ["missing", undefined],
  ["null", null],
  ["empty", ""],
  ["11", "11"],
  ["M11L", "M11L"],
  ["constructor", "constructor"],
  ["a String object", new String("leap-month-11")],
  ["an array", ["leap-month-11"]],
];

describe("addDateInJapaneseLunisolarCalendar", () => {
  it.each`
    iso             | units                                         | expected        | why
    ${"2026-12-23"} | ${{ months: 1 }}                              | ${"2027-01-22"} | ${"ordinary month"}
    ${"2025-07-25"} | ${{ months: 1 }}                              | ${"2025-08-23"} | ${"M06L -> M07"}
    ${"2025-06-25"} | ${{ months: 1 }}                              | ${"2025-07-25"} | ${"M06 -> M06L"}
    ${"2025-07-25"} | ${{ years: 11 }}                              | ${"2036-07-23"} | ${"2036 has M06L too"}
    ${"2025-07-25"} | ${{ years: 1 }}                               | ${"2026-07-14"} | ${"M06L constrains to M06"}
    ${"2025-01-29"} | ${{ months: 13 }}                             | ${"2026-02-17"} | ${"leap year, New Year to New Year"}
    ${"2026-12-23"} | ${{ years: 1, months: 2, weeks: 3, days: 4 }} | ${"2028-03-06"} | ${"all four units"}
    ${"2033-08-24"} | ${{ months: 1 }}                              | ${"2033-09-22"} | ${"day 30 clamps to 29"}
    ${"2033-01-31"} | ${{ months: 12 }}                             | ${"2034-01-20"} | ${"months count alike in all three"}
    ${"2034-02-19"} | ${{ years: 1 }}                               | ${"2035-02-08"} | ${"M01 or M01L, one result"}
    ${"1888-02-12"} | ${{ years: 214 }}                             | ${"2102-02-17"} | ${"whole table"}
    ${"2103-02-05"} | ${{ days: 1 }}                                | ${"2103-02-06"} | ${"last date"}
  `(
    "adds $units to '$iso' as '$expected' in every resolution ($why)",
    ({ iso, units, expected }) => {
      for (const resolution of RESOLUTIONS) {
        expect(
          addDateInJapaneseLunisolarCalendar(iso, units, resolution),
          resolution,
        ).toBe(expected);
      }
    },
  );

  it.each`
    iso             | units            | why
    ${"2025-07-25"} | ${{ years: 1 }}  | ${"2026 has no M06L"}
    ${"2033-08-24"} | ${{ months: 1 }} | ${"day 30 does not exist"}
  `("returns '' for $units on '$iso' under reject ($why)", ({ iso, units }) => {
    for (const resolution of RESOLUTIONS) {
      expect(
        addDateInJapaneseLunisolarCalendar(iso, units, resolution, {
          overflow: "reject",
        }),
        resolution,
      ).toBe("");
    }
  });

  it.each`
    iso             | units            | expected        | why
    ${"2026-12-23"} | ${{ months: 1 }} | ${"2027-01-22"} | ${"nothing to clamp"}
    ${"2025-07-25"} | ${{ years: 11 }} | ${"2036-07-23"} | ${"2036 has M06L"}
  `(
    "adds $units to '$iso' as '$expected' under reject ($why)",
    ({ iso, units, expected }) => {
      for (const resolution of RESOLUTIONS) {
        expect(
          addDateInJapaneseLunisolarCalendar(iso, units, resolution, {
            overflow: "reject",
          }),
          resolution,
        ).toBe(expected);
      }
    },
  );

  it.each`
    iso             | units           | overflow       | eleven          | seven           | one
    ${"2032-02-11"} | ${{ years: 2 }} | ${"constrain"} | ${"2034-02-19"} | ${"2034-02-19"} | ${"2034-01-20"}
    ${"2033-01-31"} | ${{ years: 1 }} | ${"constrain"} | ${"2034-02-19"} | ${"2034-02-19"} | ${"2034-01-20"}
    ${"2033-12-22"} | ${{ years: 1 }} | ${"constrain"} | ${"2034-12-11"} | ${"2034-12-11"} | ${"2035-01-10"}
    ${"2033-12-22"} | ${{ years: 1 }} | ${"reject"}    | ${""}           | ${"2034-12-11"} | ${"2035-01-10"}
  `(
    "adds $units to '$iso' under '$overflow' by resolution",
    ({ iso, units, overflow, eleven, seven, one }) => {
      expect(
        RESOLUTIONS.map((resolution) =>
          addDateInJapaneseLunisolarCalendar(iso, units, resolution, {
            overflow,
          }),
        ),
      ).toEqual([eleven, seven, one]);
    },
  );

  it.each`
    iso                           | units                        | label
    ${"1888-02-12"}               | ${{ months: 2659 }}          | ${"one month past the table"}
    ${"2103-02-06"}               | ${{ days: 1 }}               | ${"past the last date"}
    ${"1888-02-12"}               | ${{ days: -1 }}              | ${"a day before the first date"}
    ${"1888-02-12"}               | ${{ months: -1 }}            | ${"a month before the first date"}
    ${"1888-02-12"}               | ${{ years: -1 }}             | ${"a year before the first date"}
    ${"1888-02-11"}               | ${{ days: 1 }}               | ${"a start before the range with a result inside"}
    ${"2103-03-01"}               | ${{ days: -60 }}             | ${"a start after the range with a result inside"}
    ${"2103-02-07"}               | ${{ days: -1 }}              | ${"a start one day after the range"}
    ${"2026-12-23"}               | ${{ years: 1_000_000_000 }}  | ${"1e9 years"}
    ${"2026-12-23"}               | ${{ years: -1_000_000_000 }} | ${"-1e9 years"}
    ${"2026-12-23"}               | ${{ months: 1_000_000_000 }} | ${"1e9 months"}
    ${"2026-12-23"}               | ${{ months: -1e9 }}          | ${"-1e9 months"}
    ${"2026-12-23"}               | ${{ years: 1, days: -1 }}    | ${"mixed signs"}
    ${"2026-12-23"}               | ${{ months: 1.5 }}           | ${"a fraction"}
    ${"2026-12-23"}               | ${{ hours: 1 }}              | ${"a time key"}
    ${"2026-12-23"}               | ${{ month: 1 }}              | ${"a singular key"}
    ${"2026-12-23"}               | ${{}}                        | ${"no amounts"}
    ${"2026-12-23"}               | ${null}                      | ${"null units"}
    ${"2024-02-30"}               | ${{ days: 1 }}               | ${"a date that does not exist"}
    ${"2026-12-23T00:00"}         | ${{ days: 1 }}               | ${"a date-time"}
    ${"2026-12-23[u-ca=chinese]"} | ${{ days: 1 }}               | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(
      addDateInJapaneseLunisolarCalendar(iso, units, "leap-month-11"),
    ).toBe("");
  });

  it("returns '' for null options and an unknown overflow", () => {
    for (const options of [null, { overflow: "clamp" }]) {
      expect(
        addDateInJapaneseLunisolarCalendar(
          "2026-12-23",
          { months: 1 },
          "leap-month-11",
          options as never,
        ),
      ).toBe("");
    }
  });

  it.each(
    INVALID_RESOLUTIONS.map(([label, resolution]) => ({ label, resolution })),
  )("returns '' for a resolution that is $label", ({ resolution }) => {
    expect(
      addDateInJapaneseLunisolarCalendar(
        "2026-12-23",
        { days: 1 },
        resolution as never,
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInJapaneseLunisolarCalendar(
          make() as string,
          { days: 1 },
          "leap-month-11",
        ),
        kind,
      ).toBe("");
    }
  });
});
