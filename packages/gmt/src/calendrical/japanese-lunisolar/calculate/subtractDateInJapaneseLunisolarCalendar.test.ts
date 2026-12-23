import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInJapaneseLunisolarCalendar } from "./subtractDateInJapaneseLunisolarCalendar";

const RESOLUTIONS = ["leap-month-11", "leap-month-7", "leap-month-1"] as const;

describe("subtractDateInJapaneseLunisolarCalendar", () => {
  it.each`
    iso             | units             | expected        | why
    ${"1889-01-31"} | ${{ years: 1 }}   | ${"1888-02-12"} | ${"back to the first date"}
    ${"1888-03-13"} | ${{ months: 1 }}  | ${"1888-02-12"} | ${"back to the first date"}
    ${"2102-02-17"} | ${{ years: 214 }} | ${"1888-02-12"} | ${"whole table"}
    ${"2036-07-23"} | ${{ years: 3 }}   | ${"2033-06-27"} | ${"2033 has no M06L"}
    ${"2034-01-20"} | ${{ months: 1 }}  | ${"2033-12-22"} | ${"into the 2033 winter"}
    ${"2034-03-20"} | ${{ months: 7 }}  | ${"2033-08-25"} | ${"across the 2033 winter"}
    ${"2103-02-06"} | ${{ days: 1 }}    | ${"2103-02-05"} | ${"from the last date"}
    ${"2103-02-05"} | ${{ days: -1 }}   | ${"2103-02-06"} | ${"to the last date"}
  `(
    "subtracts $units from '$iso' as '$expected' in every resolution ($why)",
    ({ iso, units, expected }) => {
      for (const resolution of RESOLUTIONS) {
        expect(
          subtractDateInJapaneseLunisolarCalendar(iso, units, resolution),
          resolution,
        ).toBe(expected);
      }
    },
  );

  // The starts of the 2033-34 months are NAOJ's (2033年問題). 2033-01-01 is day 1 of the month
  // whose day 30 is 2033-01-30.
  it.each`
    iso             | overflow       | eleven          | seven           | one             | why
    ${"2034-12-11"} | ${"constrain"} | ${"2033-11-22"} | ${"2033-12-22"} | ${"2033-11-22"} | ${"M11 1 of 2033 moves"}
    ${"2034-01-20"} | ${"constrain"} | ${"2033-01-01"} | ${"2033-01-01"} | ${"2033-01-31"} | ${"from M12 or M01"}
    ${"2034-02-19"} | ${"constrain"} | ${"2033-01-31"} | ${"2033-01-31"} | ${"2033-01-31"} | ${"M01L constrains to M01"}
    ${"2034-02-19"} | ${"reject"}    | ${"2033-01-31"} | ${"2033-01-31"} | ${""}           | ${"2033 has no M01L"}
  `(
    "subtracts a year from '$iso' under '$overflow' by resolution ($why)",
    ({ iso, overflow, eleven, seven, one }) => {
      expect(
        RESOLUTIONS.map((resolution) =>
          subtractDateInJapaneseLunisolarCalendar(
            iso,
            { years: 1 },
            resolution,
            { overflow },
          ),
        ),
      ).toEqual([eleven, seven, one]);
    },
  );

  // Lunar 2025 and 2036 both have M06L.
  it("keeps a leap month the target year has, under reject", () => {
    for (const resolution of RESOLUTIONS) {
      expect(
        subtractDateInJapaneseLunisolarCalendar(
          "2036-07-23",
          { years: 11 },
          resolution,
          { overflow: "reject" },
        ),
        resolution,
      ).toBe("2025-07-25");
    }
  });

  it("returns '' under reject for a leap month the target year lacks", () => {
    expect(
      subtractDateInJapaneseLunisolarCalendar(
        "2036-07-23",
        { years: 3 },
        "leap-month-11",
        { overflow: "reject" },
      ),
    ).toBe("");
  });

  it("adds a negated amount", () => {
    expect(
      subtractDateInJapaneseLunisolarCalendar(
        "2026-12-23",
        { months: -1 },
        "leap-month-11",
      ),
    ).toBe("2027-01-22");
  });

  it.each`
    iso             | units                        | label
    ${"1888-02-12"} | ${{ days: 1 }}               | ${"a day before the first date"}
    ${"2103-03-01"} | ${{ days: 60 }}              | ${"a start after the range with a result inside"}
    ${"2103-02-07"} | ${{ days: 1 }}               | ${"a start one day after the range"}
    ${"2103-02-06"} | ${{ days: -1 }}              | ${"a day after the last date"}
    ${"1888-02-11"} | ${{ days: -1 }}              | ${"a start before the range with a result inside"}
    ${"2026-12-23"} | ${{ months: 1_000_000_000 }} | ${"1e9 months"}
    ${"2026-12-23"} | ${{ years: 1, days: -1 }}    | ${"mixed signs"}
    ${"2026-12-23"} | ${{ hours: 1 }}              | ${"a time key"}
    ${"2026-12-23"} | ${{}}                        | ${"no amounts"}
    ${"2024-02-30"} | ${{ days: 1 }}               | ${"a date that does not exist"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(
      subtractDateInJapaneseLunisolarCalendar(iso, units, "leap-month-11"),
    ).toBe("");
  });

  it("returns '' for null options and an unknown overflow", () => {
    for (const options of [null, { overflow: "clamp" }]) {
      expect(
        subtractDateInJapaneseLunisolarCalendar(
          "2026-12-23",
          { months: 1 },
          "leap-month-11",
          options as never,
        ),
      ).toBe("");
    }
  });

  it.each`
    resolution                     | label
    ${undefined}                   | ${"undefined"}
    ${null}                        | ${"null"}
    ${""}                          | ${"''"}
    ${"11"}                        | ${"'11'"}
    ${"M11L"}                      | ${"'M11L'"}
    ${"constructor"}               | ${"'constructor'"}
    ${new String("leap-month-11")} | ${"new String('leap-month-11')"}
    ${["leap-month-11"]}           | ${"['leap-month-11']"}
  `("returns '' with resolution $label", ({ resolution }) => {
    expect(
      subtractDateInJapaneseLunisolarCalendar(
        "2026-12-23",
        { days: 1 },
        resolution,
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInJapaneseLunisolarCalendar(
          make() as string,
          { days: 1 },
          "leap-month-11",
        ),
        kind,
      ).toBe("");
    }
  });
});
