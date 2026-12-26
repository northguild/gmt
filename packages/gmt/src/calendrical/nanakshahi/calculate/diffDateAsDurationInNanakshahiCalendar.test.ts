import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import type { DateDurationUnit } from "../../../types";
import { diffDateAsDurationInNanakshahiCalendar } from "./diffDateAsDurationInNanakshahiCalendar";

const UNITS: DateDurationUnit[] = ["years", "months", "weeks", "days"];

describe("diffDateAsDurationInNanakshahiCalendar", () => {
  it.each`
    from            | to              | years          | months        | weeks         | days
    ${"2003-03-14"} | ${"2026-12-26"} | ${"P23Y9M12D"} | ${"P285M12D"} | ${"P1241W1D"} | ${"P8688D"}
    ${"2003-08-15"} | ${"2003-09-14"} | ${"P30D"}      | ${"P30D"}     | ${"P4W2D"}    | ${"P30D"}
    ${"2003-08-15"} | ${"2003-09-15"} | ${"P1M1D"}     | ${"P1M1D"}    | ${"P4W3D"}    | ${"P31D"}
    ${"2004-03-13"} | ${"2005-03-13"} | ${"P11M30D"}   | ${"P11M30D"}  | ${"P52W1D"}   | ${"P365D"}
    ${"2004-03-13"} | ${"2008-03-13"} | ${"P4Y"}       | ${"P48M"}     | ${"P208W5D"}  | ${"P1461D"}
    ${"2004-02-29"} | ${"2005-03-01"} | ${"P1Y"}       | ${"P12M"}     | ${"P52W2D"}   | ${"P366D"}
    ${"1999-03-14"} | ${"2003-03-14"} | ${"P4Y"}       | ${"P48M"}     | ${"P208W5D"}  | ${"P1461D"}
    ${"1469-03-13"} | ${"1469-03-14"} | ${"P1D"}       | ${"P1D"}      | ${"P1D"}      | ${"P1D"}
  `(
    "counts $from to $to as $years, $months, $weeks and $days",
    ({ from, to, ...expected }) => {
      for (const unit of UNITS) {
        expect(
          diffDateAsDurationInNanakshahiCalendar(from, to, unit),
          unit,
        ).toBe(expected[unit]);
      }
    },
  );

  it.each`
    from            | to              | years          | months        | weeks         | days
    ${"2003-03-14"} | ${"2026-12-26"} | ${"P23Y9M12D"} | ${"P285M12D"} | ${"P1241W1D"} | ${"P8688D"}
    ${"2003-08-15"} | ${"2003-09-14"} | ${"P30D"}      | ${"P30D"}     | ${"P4W2D"}    | ${"P30D"}
    ${"2003-08-15"} | ${"2003-09-15"} | ${"P1M1D"}     | ${"P1M1D"}    | ${"P4W3D"}    | ${"P31D"}
    ${"2004-03-13"} | ${"2005-03-13"} | ${"P11M30D"}   | ${"P11M30D"}  | ${"P52W1D"}   | ${"P365D"}
    ${"2004-03-13"} | ${"2008-03-13"} | ${"P4Y"}       | ${"P48M"}     | ${"P208W5D"}  | ${"P1461D"}
    ${"2004-02-29"} | ${"2005-03-01"} | ${"P1Y"}       | ${"P12M"}     | ${"P52W2D"}   | ${"P366D"}
    ${"1999-03-14"} | ${"2003-03-14"} | ${"P4Y"}       | ${"P48M"}     | ${"P208W5D"}  | ${"P1461D"}
    ${"1469-03-13"} | ${"1469-03-14"} | ${"P1D"}       | ${"P1D"}      | ${"P1D"}      | ${"P1D"}
  `(
    "counts $to back to $from as -$years, -$months, -$weeks and -$days",
    ({ from, to, ...expected }) => {
      for (const unit of UNITS) {
        expect(
          diffDateAsDurationInNanakshahiCalendar(to, from, unit),
          unit,
        ).toBe(`-${expected[unit]}`);
      }
    },
  );

  it.each`
    from            | to              | expected
    ${"2004-02-29"} | ${"2005-02-28"} | ${"P11M29D"}
    ${"2005-02-28"} | ${"2004-02-29"} | ${"-P11M30D"}
  `(
    "counts $from to $to in years as $expected, from the first date",
    ({ from, to, expected }) => {
      expect(diffDateAsDurationInNanakshahiCalendar(from, to, "years")).toBe(
        expected,
      );
    },
  );

  it.each`
    unit
    ${"years"}
    ${"months"}
    ${"weeks"}
    ${"days"}
  `("gives PT0S for equal dates in '$unit'", ({ unit }) => {
    expect(
      diffDateAsDurationInNanakshahiCalendar("2026-12-26", "2026-12-26", unit),
    ).toBe("PT0S");
  });

  it.each`
    unit       | expected
    ${"year"}  | ${"P23Y9M12D"}
    ${"month"} | ${"P285M12D"}
    ${"week"}  | ${"P1241W1D"}
    ${"day"}   | ${"P8688D"}
  `("reads the singular unit '$unit' as its plural", ({ unit, expected }) => {
    expect(
      diffDateAsDurationInNanakshahiCalendar("2003-03-14", "2026-12-26", unit),
    ).toBe(expected);
  });

  it.each`
    date1           | date2                 | unit
    ${"2003-03-14"} | ${"2026-12-26"}       | ${"hours"}
    ${"2003-03-14"} | ${"2026-12-26"}       | ${"fortnights"}
    ${"2024-02-30"} | ${"2026-12-26"}       | ${"days"}
    ${"2003-03-14"} | ${"2026-12-26T00:00"} | ${"days"}
  `(
    "returns '' from '$date1' to '$date2' in '$unit'",
    ({ date1, date2, unit }) => {
      expect(
        diffDateAsDurationInNanakshahiCalendar(date1, date2, unit as never),
      ).toBe("");
    },
  );

  it("returns '' for a date that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      const bad = make() as never;
      expect(
        diffDateAsDurationInNanakshahiCalendar(bad, "2026-12-26", "days"),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInNanakshahiCalendar("2026-12-26", bad, "days"),
        kind,
      ).toBe("");
    }
  });
});
