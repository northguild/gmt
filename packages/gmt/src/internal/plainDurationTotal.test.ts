import { Temporal } from "./temporal";
import { type PlainTotalUnit, plainDurationTotal } from "./plainDurationTotal";

const total = (
  anchor: string,
  duration: Temporal.DurationLike,
  unit: PlainTotalUnit,
): number =>
  plainDurationTotal(
    Temporal.PlainDate.from(anchor),
    Temporal.Duration.from(duration),
    unit,
  );

describe("plainDurationTotal", () => {
  // Plain days are 24 hours: 1 day is 24 hours, 1/7 week, and 90 minutes is 1.5 hours.
  it.each`
    duration                  | unit            | expected
    ${{ days: 1 }}            | ${"hour"}       | ${24}
    ${{ days: 1 }}            | ${"week"}       | ${1 / 7}
    ${{ days: 2, hours: 12 }} | ${"day"}        | ${2.5}
    ${{ minutes: 90 }}        | ${"hour"}       | ${1.5}
    ${{ days: -1 }}           | ${"day"}        | ${-1}
    ${{ nanoseconds: 1 }}     | ${"nanosecond"} | ${1}
  `(
    "totals $duration in $unit as $expected",
    ({ duration, unit, expected }) => {
      expect(total("2024-03-15", duration, unit)).toBe(expected);
    },
  );

  // 2024-01-31 + 29 days is 2024-02-29. The own count (0 months) leaves the target past the
  // window 01-31 to 02-29 (29 days), so the window moves one month: 02-29 to 03-31 is 31 days,
  // and 12 hours is 0.5 / 31 of it (TC39 ComputeNudgeWindow with additionalShift).
  it("moves the window one unit when the count is one short", () => {
    expect(total("2024-01-31", { days: 29, hours: 12 }, "month")).toBe(
      1 + 0.5 / 31,
    );
  });

  // Windows are measured from anchor + whole units, each added with constrain.
  it.each`
    anchor          | duration                   | unit       | expected
    ${"2024-01-15"} | ${{ days: 31 }}            | ${"month"} | ${1}
    ${"2024-01-15"} | ${{ days: 16 }}            | ${"month"} | ${16 / 31}
    ${"2024-01-15"} | ${{ days: -15 }}           | ${"month"} | ${-15 / 31}
    ${"2024-03-01"} | ${{ days: -29 }}           | ${"month"} | ${-1}
    ${"2023-01-01"} | ${{ days: 365 }}           | ${"year"}  | ${1}
    ${"2024-01-01"} | ${{ days: 183 }}           | ${"year"}  | ${183 / 366}
    ${"2024-01-01"} | ${{ months: 2, days: 10 }} | ${"month"} | ${2 + 10 / 31}
    ${"2024-01-01"} | ${{ years: 1, months: 1 }} | ${"year"}  | ${1 + 31 / 365}
  `(
    "totals $duration from '$anchor' in $unit as $expected",
    ({ anchor, duration, unit, expected }) => {
      expect(total(anchor, duration, unit)).toBeCloseTo(expected, 12);
    },
  );

  // Past the last date the window boundary is built one 400-year cycle (4800 months, 400 years)
  // nearer and its 146,097 days added: September 275760 has 30 days, so 13 days is 13 / 30.
  it.each`
    anchor             | duration        | unit       | expected
    ${"+275760-08-31"} | ${{ days: 13 }} | ${"month"} | ${13 / 30}
    ${"+275760-09-12"} | ${{ days: 1 }}  | ${"year"}  | ${1 / 365}
  `(
    "measures $duration from '$anchor' in $unit although the next boundary is out of range",
    ({ anchor, duration, unit, expected }) => {
      expect(total(anchor, duration, unit)).toBeCloseTo(expected, 12);
    },
  );

  // Mirror at the first date: the window goes back from 04-20 -271821 to 04-20 -271822, which
  // holds no leap day (-271822 is not divisible by 4, so February -271821 has 28 days).
  // The total re-differences the anchor and the target, so day, week and month totals of a
  // duration that carries years or months follow the calendar from the anchor (2024 is a leap year).
  // 2024-01-01 + 1 year 1 month is 2025-02-01: 13 whole months, 397 days.
  // 2024-01-01 + 1 month is 2024-02-01: 31 days. A year is 366 days = 366 / 7 weeks.
  // Backwards, 2024-01-01 - 1 year 1 month is 2022-12-01: 13 months, 396 days (365 + 31).
  it.each`
    duration                     | unit       | expected
    ${{ years: 1, months: 1 }}   | ${"month"} | ${13}
    ${{ years: 1, months: 1 }}   | ${"day"}   | ${397}
    ${{ months: 1 }}             | ${"day"}   | ${31}
    ${{ years: 1 }}              | ${"week"}  | ${366 / 7}
    ${{ years: -1, months: -1 }} | ${"month"} | ${-13}
    ${{ years: -1, months: -1 }} | ${"day"}   | ${-396}
  `(
    "counts $duration in $unit from 2024-01-01 as $expected",
    ({ duration, unit, expected }) => {
      expect(total("2024-01-01", duration, unit)).toBe(expected);
    },
  );

  // 2019-07-31 + 1308 days is 2023-02-28; 43 months from the anchor is also 2023-02-28 (clamped),
  // so 3 h 14 min 11 s (11651 s) sit in the window 2023-02-28 to 2023-03-31, 31 days.
  it("counts a time part of a month inside the window of the last whole month", () => {
    expect(
      total(
        "2019-07-31",
        { days: 1308, hours: 3, minutes: 14, seconds: 11 },
        "month",
      ),
    ).toBeCloseTo(43 + 11651 / (31 * 86400), 12);
  });

  // On the last date with a time part: from +275760-09-12, 1 day 12 hours (36 h) ends on the last
  // date +275760-09-13. The month window +275760-09-12 to the 12th of the next month is 30 days
  // (720 h), the year window 365 days (8760 h): the next boundary is past the range, so it is built
  // one 400-year cycle nearer.
  it.each`
    unit       | expected
    ${"month"} | ${36 / 720}
    ${"year"}  | ${36 / 8760}
  `(
    "counts a time part ending on the last date in $unit",
    ({ unit, expected }) => {
      expect(total("+275760-09-12", { days: 1, hours: 12 }, unit)).toBeCloseTo(
        expected,
        12,
      );
    },
  );

  it("measures backwards from the first date", () => {
    expect(total("-271821-04-20", { days: -1 }, "year")).toBeCloseTo(
      -1 / 365,
      12,
    );
  });

  it("returns 0, not -0, for a zero duration", () => {
    expect(Object.is(total("2024-01-01", { days: 0 }, "month"), 0)).toBe(true);
  });

  // The cycle shift is only for Gregorian-structured calendars; hebrew has no window past the end.
  it("throws RangeError for hebrew past the last date", () => {
    expect(() =>
      total("+275760-09-12[u-ca=hebrew]", { days: 1 }, "month"),
    ).toThrow(RangeError);
  });
});
