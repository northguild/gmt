import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { diffDateAsDuration } from "../../../plain/calculate/diffDateAsDuration";
import { addDateInJapaneseLunisolarCalendar } from "./addDateInJapaneseLunisolarCalendar";
import { diffDateAsDurationInJapaneseLunisolarCalendar } from "./diffDateAsDurationInJapaneseLunisolarCalendar";

const RESOLUTIONS = ["leap-month-11", "leap-month-7", "leap-month-1"] as const;

// Pairs for the weeks/days and round-trip checks; every first day is the 29th or earlier.
const PAIRS = [
  ["1888-02-12", "1889-01-31"],
  ["1890-01-21", "1946-06-15"],
  ["2025-07-25", "2026-07-14"],
  ["2026-12-23", "2025-01-29"],
  ["2032-02-11", "2035-02-08"],
  ["2033-12-22", "2034-12-11"],
  ["2034-03-20", "2033-08-25"],
  ["2100-03-01", "1900-01-01"],
] as const;

describe("diffDateAsDurationInJapaneseLunisolarCalendar", () => {
  it.each`
    date1           | date2           | years             | months          | why
    ${"2026-02-17"} | ${"2027-02-07"} | ${"P1Y"}          | ${"P12M"}       | ${"a year of 12 months"}
    ${"2025-01-29"} | ${"2026-02-17"} | ${"P1Y"}          | ${"P13M"}       | ${"a leap year"}
    ${"2025-07-25"} | ${"2026-07-14"} | ${"P12M"}         | ${"P12M"}       | ${"from M06L, which sorts after M06"}
    ${"2025-07-25"} | ${"2026-08-13"} | ${"P1Y1M"}        | ${"P13M"}       | ${"a year and a month"}
    ${"2026-02-17"} | ${"2026-12-23"} | ${"P10M14D"}      | ${"P10M14D"}    | ${"months and days"}
    ${"2032-02-11"} | ${"2035-02-08"} | ${"P3Y"}          | ${"P37M"}       | ${"across the 2033 winter"}
    ${"2034-03-20"} | ${"2033-08-25"} | ${"-P7M"}         | ${"-P7M"}       | ${"backwards"}
    ${"1888-02-12"} | ${"2103-02-06"} | ${"P214Y11M28D"}  | ${"P2658M28D"}  | ${"the whole range"}
    ${"2103-02-06"} | ${"1888-02-12"} | ${"-P214Y11M28D"} | ${"-P2658M28D"} | ${"the whole range backwards"}
  `(
    "diffs '$date1' to '$date2' as '$years' and '$months' in every resolution ($why)",
    ({ date1, date2, years, months }) => {
      for (const resolution of RESOLUTIONS) {
        expect(
          [
            diffDateAsDurationInJapaneseLunisolarCalendar(
              date1,
              date2,
              "years",
              resolution,
            ),
            diffDateAsDurationInJapaneseLunisolarCalendar(
              date1,
              date2,
              "months",
              resolution,
            ),
          ],
          resolution,
        ).toEqual([years, months]);
      }
    },
  );

  it.each`
    date1           | date2           | eleven    | seven     | one
    ${"2033-01-31"} | ${"2034-02-19"} | ${"P1Y"}  | ${"P1Y"}  | ${"P1Y1M"}
    ${"2033-01-31"} | ${"2034-01-20"} | ${"P12M"} | ${"P12M"} | ${"P1Y"}
    ${"2033-12-22"} | ${"2034-12-11"} | ${"P12M"} | ${"P1Y"}  | ${"P12M"}
  `(
    "diffs '$date1' to '$date2' in years by resolution",
    ({ date1, date2, eleven, seven, one }) => {
      expect(
        RESOLUTIONS.map((resolution) =>
          diffDateAsDurationInJapaneseLunisolarCalendar(
            date1,
            date2,
            "years",
            resolution,
          ),
        ),
      ).toEqual([eleven, seven, one]);
    },
  );

  it("diffs '2033-12-22' to '2034-12-11' as 'P12M' in months in every resolution", () => {
    for (const resolution of RESOLUTIONS) {
      expect(
        diffDateAsDurationInJapaneseLunisolarCalendar(
          "2033-12-22",
          "2034-12-11",
          "months",
          resolution,
        ),
        resolution,
      ).toBe("P12M");
    }
  });

  // 2025-07-25 is M06L 1; 2026-08-20 is M07 8 of 2026, 391 days later.
  it.each`
    singular   | plural      | expected
    ${"year"}  | ${"years"}  | ${"P1Y1M7D"}
    ${"month"} | ${"months"} | ${"P13M7D"}
    ${"week"}  | ${"weeks"}  | ${"P55W6D"}
    ${"day"}   | ${"days"}   | ${"P391D"}
  `(
    "diffs in '$singular' and '$plural' as '$expected'",
    ({ singular, plural, expected }) => {
      for (const unit of [singular, plural]) {
        expect(
          diffDateAsDurationInJapaneseLunisolarCalendar(
            "2025-07-25",
            "2026-08-20",
            unit,
            "leap-month-11",
          ),
          unit,
        ).toBe(expected);
      }
    },
  );

  it.each`
    unit
    ${"weeks"}
    ${"days"}
  `("agrees with diffDateAsDuration in '$unit'", ({ unit }) => {
    for (const [date1, date2] of PAIRS) {
      for (const resolution of RESOLUTIONS) {
        expect(
          diffDateAsDurationInJapaneseLunisolarCalendar(
            date1,
            date2,
            unit,
            resolution,
          ),
          `${date1} ${date2} ${resolution}`,
        ).toBe(diffDateAsDuration(date1, date2, unit));
      }
    }
  });

  it("adds a months duration back to the first date to give the second", () => {
    for (const [date1, date2] of PAIRS) {
      for (const resolution of RESOLUTIONS) {
        const duration = diffDateAsDurationInJapaneseLunisolarCalendar(
          date1,
          date2,
          "months",
          resolution,
        );
        const match = /^(-?)P(?:(\d+)M)?(?:(\d+)D)?$/.exec(duration);
        expect(match, duration).not.toBeNull();
        const sign = match?.[1] === "-" ? -1 : 1;
        const units = {
          months: sign * Number(match?.[2] ?? 0),
          days: sign * Number(match?.[3] ?? 0),
        };
        expect(
          addDateInJapaneseLunisolarCalendar(date1, units, resolution),
          `${date1} ${duration} ${resolution}`,
        ).toBe(date2);
      }
    }
  });

  it.each`
    unit
    ${"years"}
    ${"days"}
  `("returns 'PT0S' for equal dates in '$unit'", ({ unit }) => {
    expect(
      diffDateAsDurationInJapaneseLunisolarCalendar(
        "2026-12-23",
        "2026-12-23",
        unit,
        "leap-month-11",
      ),
    ).toBe("PT0S");
  });

  it.each`
    date1                         | date2           | unit         | label
    ${"1888-02-11"}               | ${"2026-12-23"} | ${"days"}    | ${"a first date before the range"}
    ${"2026-12-23"}               | ${"1888-02-11"} | ${"days"}    | ${"a second date before the range"}
    ${"2103-02-07"}               | ${"2026-12-23"} | ${"days"}    | ${"a first date after the range"}
    ${"2026-12-23"}               | ${"2103-02-07"} | ${"days"}    | ${"a second date after the range"}
    ${"2103-02-07"}               | ${"2103-02-07"} | ${"days"}    | ${"equal dates outside the range"}
    ${"2026-12-23"}               | ${"2027-12-23"} | ${"hours"}   | ${"a time unit"}
    ${"2026-12-23"}               | ${"2027-12-23"} | ${"quarter"} | ${"quarter"}
    ${"2026-12-23"}               | ${"2027-12-23"} | ${null}      | ${"a null unit"}
    ${"2024-02-30"}               | ${"2026-12-23"} | ${"days"}    | ${"a first date that does not exist"}
    ${"2026-12-23"}               | ${"2024-02-30"} | ${"days"}    | ${"a second date that does not exist"}
    ${"2026-12-23T00:00"}         | ${"2026-12-23"} | ${"days"}    | ${"a date-time"}
    ${"2026-12-23[u-ca=chinese]"} | ${"2026-12-23"} | ${"days"}    | ${"an annotation"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInJapaneseLunisolarCalendar(
        date1,
        date2,
        unit,
        "leap-month-11",
      ),
    ).toBe("");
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
    // Equal dates still need a valid resolution.
    for (const date2 of ["2027-12-23", "2026-12-23"]) {
      expect(
        diffDateAsDurationInJapaneseLunisolarCalendar(
          "2026-12-23",
          date2,
          "days",
          resolution,
        ),
      ).toBe("");
    }
  });

  it("returns '' for a date that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        [
          diffDateAsDurationInJapaneseLunisolarCalendar(
            make() as string,
            "2026-12-23",
            "days",
            "leap-month-11",
          ),
          diffDateAsDurationInJapaneseLunisolarCalendar(
            "2026-12-23",
            make() as string,
            "days",
            "leap-month-11",
          ),
        ],
        kind,
      ).toEqual(["", ""]);
    }
  });
});
