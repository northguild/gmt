import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { BURMESE_ROWS } from "../../../test/computedCalendar/burmeseRows";
import { addDateInBurmeseCalendar } from "./addDateInBurmeseCalendar";
import { diffDateAsDurationInBurmeseCalendar } from "./diffDateAsDurationInBurmeseCalendar";

describe("diffDateAsDurationInBurmeseCalendar", () => {
  it.each`
    date1           | date2           | unit        | expected    | burmese
    ${"2026-03-18"} | ${"2027-04-07"} | ${"years"}  | ${"P1Y"}    | ${"1388 M01 1 -> 1389 M01 1"}
    ${"2026-03-18"} | ${"2027-04-07"} | ${"months"} | ${"P13M"}   | ${"a watat year has 13 months"}
    ${"2026-06-29"} | ${"2027-07-18"} | ${"years"}  | ${"P1Y"}    | ${"1388 M03L 15 -> 1389 M04 15: M03L sorts before M04, so the year is complete"}
    ${"2027-07-18"} | ${"2026-06-29"} | ${"years"}  | ${"-P1Y1M"} | ${"backwards: 1388 M04 15 is a year back, M03L 15 a month more"}
    ${"2026-06-29"} | ${"2027-07-18"} | ${"months"} | ${"P13M"}   | ${"13 months"}
    ${"2026-06-29"} | ${"2027-07-19"} | ${"years"}  | ${"P1Y1D"}  | ${"one day on"}
    ${"2026-06-29"} | ${"2029-06-25"} | ${"years"}  | ${"P3Y"}    | ${"1388 M03L 15 -> 1391 M03L 15"}
    ${"2026-05-30"} | ${"2026-06-29"} | ${"months"} | ${"P1M"}    | ${"M03 -> M03L"}
    ${"2026-06-29"} | ${"2026-07-29"} | ${"months"} | ${"P1M"}    | ${"M03L -> M04"}
    ${"2026-06-14"} | ${"2026-06-15"} | ${"days"}   | ${"P1D"}    | ${"Nayon 30 -> M03L 1"}
    ${"2026-06-14"} | ${"2026-06-15"} | ${"months"} | ${"P1D"}    | ${"a day, not a month"}
    ${"2024-04-16"} | ${"2025-04-05"} | ${"years"}  | ${"P1Y"}    | ${"1386 M01 8 -> 1387 M01 8"}
    ${"1949-03-29"} | ${"1950-03-18"} | ${"years"}  | ${"P1Y"}    | ${"1311 M01 1 -> 1312 M01 1"}
    ${"1948-08-14"} | ${"1950-08-23"} | ${"years"}  | ${"P2Y"}    | ${"1310 M05 10 -> 1312 M05 10"}
    ${"1855-04-15"} | ${"1856-05-03"} | ${"years"}  | ${"P1Y"}    | ${"1217 M01 29 -> 1218 M01 29"}
    ${"1855-04-15"} | ${"1856-05-03"} | ${"months"} | ${"P13M"}   | ${"1217 is a little watat year: 13 months"}
    ${"1855-08-22"} | ${"1856-08-10"} | ${"years"}  | ${"P1Y"}    | ${"1217 M05 10 -> 1218 M05 10"}
    ${"1855-04-15"} | ${"1855-04-15"} | ${"days"}   | ${"PT0S"}   | ${"equal, on the first date"}
    ${"1855-04-15"} | ${"1855-04-16"} | ${"days"}   | ${"P1D"}    | ${"the first date, forward"}
    ${"2026-06-14"} | ${"2026-06-30"} | ${"weeks"}  | ${"P2W2D"}  | ${"16 days"}
    ${"2026-12-20"} | ${"2026-12-20"} | ${"days"}   | ${"PT0S"}   | ${"equal"}
    ${"2026-03-18"} | ${"2027-04-07"} | ${"year"}   | ${"P1Y"}    | ${"singular unit"}
    ${"2026-03-18"} | ${"2027-04-07"} | ${"month"}  | ${"P13M"}   | ${"singular unit"}
    ${"2026-06-14"} | ${"2026-06-30"} | ${"week"}   | ${"P2W2D"}  | ${"singular unit"}
    ${"2026-06-14"} | ${"2026-06-30"} | ${"day"}    | ${"P16D"}   | ${"singular unit"}
  `(
    "diffs $date1 to $date2 in $unit as $expected ($burmese)",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInBurmeseCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it("counts the whole range in years and months", () => {
    const first = "1855-04-15";
    const last = "+275760-09-13";
    for (const unit of ["years", "months"] as const) {
      const span = diffDateAsDurationInBurmeseCalendar(first, last, unit);
      expect(span, unit).toMatch(/^P\d+[YM]/);
      expect(addDateInBurmeseCalendar(first, readUnits(span)), unit).toBe(last);
    }
  });

  it.each`
    date1                         | date2           | unit         | label
    ${"1855-04-14"}               | ${"1855-04-16"} | ${"days"}    | ${"a first date before the range"}
    ${"1855-04-16"}               | ${"1855-04-14"} | ${"months"}  | ${"a second date before the range"}
    ${"1855-03-18"}               | ${"2026-12-20"} | ${"years"}   | ${"1 Tagu 1217, before the range"}
    ${"-271821-04-19"}            | ${"2026-12-20"} | ${"days"}    | ${"the first ISO date"}
    ${"2026-12-20"}               | ${"2027-12-20"} | ${"hours"}   | ${"a time unit"}
    ${"2026-12-20"}               | ${"2027-12-20"} | ${"quarter"} | ${"quarter"}
    ${"2026-12-20"}               | ${"2027-12-20"} | ${null}      | ${"null unit"}
    ${"2024-02-30"}               | ${"2026-12-20"} | ${"days"}    | ${"a first date that does not exist"}
    ${"2026-12-20"}               | ${"2024-02-30"} | ${"days"}    | ${"a second date that does not exist"}
    ${"2024-01-07T00:00"}         | ${"2026-12-20"} | ${"days"}    | ${"a date-time"}
    ${"2026-12-20[u-ca=burmese]"} | ${"2026-12-20"} | ${"days"}    | ${"an annotation"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInBurmeseCalendar(date1, date2, unit as never),
    ).toBe("");
  });

  it("adds a diff back to the start in every unit, across the oracle rows", () => {
    const dates = BURMESE_ROWS.map((r) => r.iso);
    for (const date1 of dates) {
      for (const date2 of dates) {
        for (const unit of ["years", "months", "weeks", "days"] as const) {
          const span = diffDateAsDurationInBurmeseCalendar(date1, date2, unit);
          expect(span, `${date1} ${date2} ${unit}`).not.toBe("");
          const negative = span.startsWith("-");
          const units =
            span === "PT0S"
              ? { days: 0 }
              : readUnits(negative ? span.slice(1) : span);
          const sign = negative ? -1 : 1;
          const signed = Object.fromEntries(
            Object.entries(units).map(([k, v]) => [k, v * sign]),
          );
          expect(
            addDateInBurmeseCalendar(date1, signed),
            `${date1} ${date2} ${unit}`,
          ).toBe(date2);
        }
      }
    }
  });

  it("returns '' for a second date that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInBurmeseCalendar(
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
        diffDateAsDurationInBurmeseCalendar(
          make() as string,
          "2026-12-20",
          "days",
        ),
        kind,
      ).toBe("");
    }
  });
});

/** Read `P1Y2M3W4D` (no sign, no `PT0S`) into add units. */
function readUnits(duration: string): Record<string, number> {
  const out: Record<string, number> = {};
  const names: Record<string, string> = {
    Y: "years",
    M: "months",
    W: "weeks",
    D: "days",
  };
  for (const [, n, code] of duration.matchAll(/(\d+)([YMWD])/g)) {
    out[names[code!]!] = Number(n);
  }
  return out;
}
