import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { diffDateAsDurationInVietnameseCalendar } from "./diffDateAsDurationInVietnameseCalendar";

describe("diffDateAsDurationInVietnameseCalendar", () => {
  it.each`
    date1           | date2           | unit        | expected         | vietnamese
    ${"1985-01-21"} | ${"1986-02-09"} | ${"years"}  | ${"P1Y"}         | ${"1985 M01 1 -> 1986 M01 1"}
    ${"1985-01-21"} | ${"1986-02-09"} | ${"months"} | ${"P13M"}        | ${"a leap year has 13 months"}
    ${"1985-03-21"} | ${"1986-03-10"} | ${"years"}  | ${"P12M"}        | ${"M02L 1 -> 1986 M02 1"}
    ${"1985-03-21"} | ${"1986-03-11"} | ${"years"}  | ${"P12M1D"}      | ${"one day on"}
    ${"1986-03-11"} | ${"1985-03-21"} | ${"years"}  | ${"-P12M1D"}     | ${"swapped"}
    ${"1985-02-20"} | ${"1985-03-21"} | ${"months"} | ${"P1M"}         | ${"M02 -> M02L"}
    ${"1985-02-20"} | ${"1985-04-20"} | ${"months"} | ${"P2M"}         | ${"M02 -> M03"}
    ${"1985-03-21"} | ${"1985-01-21"} | ${"months"} | ${"-P2M"}        | ${"backwards"}
    ${"1985-01-21"} | ${"1985-04-20"} | ${"weeks"}  | ${"P12W5D"}      | ${"89 days"}
    ${"1985-01-21"} | ${"1985-04-20"} | ${"days"}   | ${"P89D"}        | ${"89 days"}
    ${"2025-07-25"} | ${"2026-07-14"} | ${"years"}  | ${"P12M"}        | ${"M06L 1 -> 2026 M06 1"}
    ${"2026-07-14"} | ${"2025-07-25"} | ${"years"}  | ${"-P12M"}       | ${"swapped"}
    ${"2025-07-25"} | ${"2026-08-13"} | ${"years"}  | ${"P1Y1M"}       | ${"a year and a month"}
    ${"2025-06-25"} | ${"2026-07-14"} | ${"years"}  | ${"P1Y"}         | ${"M06 1 -> 2026 M06 1"}
    ${"2025-06-25"} | ${"2026-07-14"} | ${"months"} | ${"P13M"}        | ${"13 months"}
    ${"2026-12-20"} | ${"2027-12-20"} | ${"years"}  | ${"P1Y11D"}      | ${"2026 M11 12 -> 2027 M11 23"}
    ${"1900-01-31"} | ${"2103-02-06"} | ${"years"}  | ${"P202Y11M28D"} | ${"the whole range"}
    ${"1900-01-31"} | ${"2103-02-06"} | ${"months"} | ${"P2510M28D"}   | ${"the whole range in months"}
    ${"2102-02-17"} | ${"2103-02-06"} | ${"years"}  | ${"P11M28D"}     | ${"the last year, to its last day"}
    ${"2103-02-05"} | ${"2103-02-06"} | ${"days"}   | ${"P1D"}         | ${"to the last date"}
    ${"2026-12-20"} | ${"2026-12-20"} | ${"days"}   | ${"PT0S"}        | ${"equal"}
    ${"2026-12-20"} | ${"2027-12-20"} | ${"year"}   | ${"P1Y11D"}      | ${"singular unit"}
    ${"1985-01-21"} | ${"1986-02-09"} | ${"month"}  | ${"P13M"}        | ${"singular unit"}
    ${"1985-01-21"} | ${"1985-04-20"} | ${"week"}   | ${"P12W5D"}      | ${"singular unit"}
    ${"1985-01-21"} | ${"1985-04-20"} | ${"day"}    | ${"P89D"}        | ${"singular unit"}
    ${"2020-05-23"} | ${"2021-05-12"} | ${"years"}  | ${"P12M"}        | ${"M04L 1 -> 2021 M04 1 (polyfill chinese)"}
    ${"2020-05-23"} | ${"2021-05-12"} | ${"months"} | ${"P12M"}        | ${"12 months (polyfill chinese)"}
    ${"2020-05-23"} | ${"2021-05-13"} | ${"years"}  | ${"P12M1D"}      | ${"one day on (polyfill chinese)"}
    ${"2021-05-13"} | ${"2020-05-23"} | ${"years"}  | ${"-P12M1D"}     | ${"swapped (polyfill chinese)"}
    ${"2020-04-23"} | ${"2020-06-21"} | ${"months"} | ${"P2M"}         | ${"M04 -> M04L -> M05 (polyfill chinese)"}
  `(
    "diffs $date1 to $date2 in $unit as $expected ($vietnamese)",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInVietnameseCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it.each`
    date1                         | date2           | unit         | label
    ${"2026-12-20"}               | ${"2027-12-20"} | ${"hours"}   | ${"a time unit"}
    ${"2026-12-20"}               | ${"2027-12-20"} | ${"quarter"} | ${"quarter"}
    ${"2026-12-20"}               | ${"2027-12-20"} | ${"decades"} | ${"decades"}
    ${"2026-12-20"}               | ${"2027-12-20"} | ${null}      | ${"null unit"}
    ${"1900-01-30"}               | ${"1900-01-31"} | ${"days"}    | ${"a first date before the table"}
    ${"1900-01-31"}               | ${"1900-01-30"} | ${"days"}    | ${"a second date before the table"}
    ${"1900-01-30"}               | ${"1900-01-30"} | ${"days"}    | ${"equal dates before the table"}
    ${"2103-02-06"}               | ${"2103-02-07"} | ${"days"}    | ${"a second date after the table"}
    ${"2103-02-07"}               | ${"2103-02-06"} | ${"days"}    | ${"a first date after the table"}
    ${"2103-02-07"}               | ${"2103-02-07"} | ${"days"}    | ${"equal dates after the table"}
    ${"2024-02-30"}               | ${"2026-12-20"} | ${"days"}    | ${"a first date that does not exist"}
    ${"2026-12-20"}               | ${"2024-02-30"} | ${"days"}    | ${"a second date that does not exist"}
    ${"2024-01-07T00:00"}         | ${"2026-12-20"} | ${"days"}    | ${"a date-time"}
    ${"2026-12-20[u-ca=chinese]"} | ${"2026-12-20"} | ${"days"}    | ${"an annotation"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInVietnameseCalendar(date1, date2, unit as never),
    ).toBe("");
  });

  it("returns '' for a second date that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInVietnameseCalendar(
          "2026-12-20",
          make() as string,
          "days",
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for a date that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInVietnameseCalendar(
          make() as string,
          "2026-12-20",
          "days",
        ),
        kind,
      ).toBe("");
    }
  });
});
