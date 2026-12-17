import { mockTemporalPlainDateFromThrow } from "../../test/mocks";
import { intervalLengthDate } from "./intervalLengthDate";

describe("intervalLengthDate", () => {
  it.each`
    start           | end             | unit       | expected
    ${"2024-01-01"} | ${"2024-01-03"} | ${"day"}   | ${2}
    ${"2024-01-01"} | ${"2024-01-16"} | ${"day"}   | ${15}
    ${"2024-01-01"} | ${"2024-01-16"} | ${"month"} | ${15 / 31}
    ${"2024-01-01"} | ${"2024-02-01"} | ${"month"} | ${1}
    ${"2024-02-29"} | ${"2024-03-01"} | ${"day"}   | ${1}
    ${"2024-01-01"} | ${"2024-01-08"} | ${"week"}  | ${1}
    ${"2024-01-01"} | ${"2025-01-01"} | ${"year"}  | ${1}
    ${"2024-01-01"} | ${"2025-01-01"} | ${"day"}   | ${366}
    ${"2023-01-01"} | ${"2024-01-01"} | ${"day"}   | ${365}
  `(
    "returns $expected $unit for $start to $end",
    ({ start, end, unit, expected }) => {
      expect(intervalLengthDate(start, end, unit)).toBeCloseTo(expected, 10);
    },
  );

  it.each`
    start           | end             | unit
    ${"2024-01-01"} | ${"2024-01-01"} | ${"day"}
    ${"2024-01-01"} | ${"2024-01-01"} | ${"month"}
  `(
    "returns 0 for zero-length $start to $end in $unit",
    ({ start, end, unit }) => {
      expect(intervalLengthDate(start, end, unit)).toBe(0);
    },
  );

  it("distinguishes from intervalCountDate on a fractional-month interval", () => {
    // intervalCountDate would report 1 month boundary crossed; intervalLengthDate reports the
    // true fraction of a month elapsed.
    const length = intervalLengthDate("2024-01-31", "2024-02-01", "month");
    expect(length).toBeGreaterThan(0);
    expect(length).toBeLessThan(1);
  });

  it.each`
    start           | end             | unit
    ${"invalid"}    | ${"2024-01-10"} | ${"day"}
    ${""}           | ${"2024-01-10"} | ${"day"}
    ${"2024-01-01"} | ${"invalid"}    | ${"day"}
    ${"2024-01-10"} | ${"2024-01-01"} | ${"day"}
    ${"2024-01-01"} | ${"2024-01-10"} | ${"invalid"}
    ${"2024-01-01"} | ${"2024-01-10"} | ${""}
    ${"2024-01-01"} | ${"2024-01-10"} | ${"hour"}
    ${"2024-01-01"} | ${"2024-01-10"} | ${"nanosecond"}
  `(
    "returns null for invalid '$start', $end, or '$unit'",
    ({ start, end, unit }) => {
      expect(intervalLengthDate(start, end, unit)).toBeNull();
    },
  );

  it.each`
    start   | end             | unit
    ${123}  | ${"2024-01-10"} | ${"day"}
    ${null} | ${"2024-01-10"} | ${"day"}
  `("returns null for wrong-type start $start", ({ start, end, unit }) => {
    expect(intervalLengthDate(start as never, end, unit)).toBeNull();
  });

  it("returns null when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(intervalLengthDate("2024-01-01", "2024-01-10", "day")).toBeNull();
  });
  // E5 (issue #78): same calendar rule as intervalCountDate. Golden verified directly against
  // temporal-polyfill 1.0.8.
  it("measures length in the shared calendar when start and end carry the same tag", () => {
    expect(
      intervalLengthDate(
        "2024-02-24[u-ca=hebrew]",
        "2024-03-25[u-ca=hebrew]",
        "months",
      ),
    ).toBe(1);
  });

  // Different calendars return null, as TC39 CalendarEquals makes until throw (native
  // Chromium 153: "Mismatched calendars." for each pair).
  it.each`
    start                          | end                           | reason
    ${"2024-10-03[u-ca=hebrew]"}   | ${"2024-11-03"}               | ${"hebrew and bare ISO"}
    ${"2024-10-03"}                | ${"2024-11-02[u-ca=gregory]"} | ${"iso8601 and gregory"}
    ${"2024-10-03[u-ca=ethiopic]"} | ${"2024-11-02[u-ca=ethioaa]"} | ${"ethiopic and ethioaa"}
  `(
    "returns null from $start to $end ($reason: different calendars)",
    ({ start, end }) => {
      expect(intervalLengthDate(start, end, "months")).toBeNull();
      expect(intervalLengthDate(start, end, "days")).toBeNull();
    },
  );

  // CORE-6: Duration.total({ unit, relativeTo: start }) of the calendar difference, per TC39
  // NudgeToCalendarUnit: whole units r1 from NonISODateUntil, plus the days from start + r1 to end
  // over the days from start + r1 to start + r1 + 1 (constrained).
  it.each`
    start                           | end                             | unit       | expected       | reason
    ${"2023-08-31[u-ca=buddhist]"}  | ${"2023-09-30[u-ca=buddhist]"}  | ${"month"} | ${1}           | ${"month-end overshoot: until is P30D, but start + 1 month constrains to Sep 30 = end, so progress is 30/30"}
    ${"2024-02-11[u-ca=hebrew]"}    | ${"2025-03-01[u-ca=hebrew]"}    | ${"year"}  | ${384 / 385}   | ${"Adar I overshoot: 384 days of the 385 to Adar 2 5785 (Adar I constrains to Adar)"}
    ${"+275760-06-07[u-ca=hebrew]"} | ${"+275760-08-19[u-ca=hebrew]"} | ${"month"} | ${2 + 14 / 29} | ${"range limit: 2 months, then 14 of Iyar's 29 days, next to the maximum"}
  `(
    "returns $expected $unit for $start to $end ($reason)",
    ({ start, end, unit, expected }) => {
      expect(intervalLengthDate(start, end, unit)).toBeCloseTo(expected, 12);
    },
  );
});

describe("intervalLengthDate chinese and dangi", () => {
  // Native Temporal total months: chinese P3M4D with a 29-day month, dangi P4M3D with a 30-day month.
  it.each`
    calendar     | start           | end             | expected
    ${"chinese"} | ${"2017-06-01"} | ${"2017-09-01"} | ${3 + 4 / 29}
    ${"dangi"}   | ${"2012-04-01"} | ${"2012-08-01"} | ${4.1}
  `(
    "measures $start to $end in $calendar as $expected months",
    ({ calendar, start, end, expected }) => {
      expect(
        intervalLengthDate(
          `${start}[u-ca=${calendar}]`,
          `${end}[u-ca=${calendar}]`,
          "month",
        ),
      ).toBeCloseTo(expected, 10);
    },
  );
});

describe("intervalLengthDate at the edges of the PlainDate range", () => {
  const MIN = "-271821-04-19";
  const MAX = "+275760-09-13";

  // Plain days are exact, so a one-day interval is 1 / (the unit's length in days). The first
  // date's April has 30 days (window 04-19 to 05-19); the year from 04-19 to the next 04-19
  // contains 29 February -271820 (a leap year), 366 days. At the last date September has 30 days
  // (window 09-12 to 10-12); the year 275760-09-12 to 275761-09-12 holds February 275761, not a
  // leap year (275761 is odd): 365 days.
  it.each`
    start              | end                | unit        | expected
    ${MIN}             | ${"-271821-04-20"} | ${"day"}    | ${1}
    ${MIN}             | ${"-271821-04-21"} | ${"days"}   | ${2}
    ${MIN}             | ${"-271821-04-20"} | ${"weeks"}  | ${1 / 7}
    ${MIN}             | ${"-271821-04-20"} | ${"month"}  | ${1 / 30}
    ${MIN}             | ${"-271821-04-20"} | ${"year"}   | ${1 / 366}
    ${"-271821-04-20"} | ${"-271821-04-21"} | ${"days"}   | ${1}
    ${"+275760-09-12"} | ${MAX}             | ${"days"}   | ${1}
    ${"+275760-09-12"} | ${MAX}             | ${"week"}   | ${1 / 7}
    ${"+275760-09-12"} | ${MAX}             | ${"months"} | ${1 / 30}
    ${"+275760-09-12"} | ${MAX}             | ${"years"}  | ${1 / 365}
  `(
    "returns $expected $unit for '$start' to '$end' at the range edge",
    ({ start, end, unit, expected }) => {
      expect(intervalLengthDate(start, end, unit)).toBeCloseTo(expected, 12);
    },
  );

  // A whole unit ending exactly on the last date is exactly that many units.
  it.each`
    start              | unit       | expected
    ${"+275760-09-06"} | ${"week"}  | ${1}
    ${"+275760-08-13"} | ${"month"} | ${1}
    ${"+275759-09-13"} | ${"year"}  | ${1}
  `(
    "returns exactly $expected $unit from '$start' to the last date",
    ({ start, unit, expected }) => {
      expect(intervalLengthDate(start, MAX, unit)).toBe(expected);
    },
  );

  // 07-31 plus one month is 08-31, then 08-31 to 09-13 is 13 days of the 30 days 08-31 to 09-30
  // (September has 30 days, so the second month clamps to 09-30), which is past the last date.
  it("clamps day 31 to September's 30 days in the window past the last date", () => {
    expect(intervalLengthDate("+275760-07-31", MAX, "month")).toBeCloseTo(
      1 + 13 / 30,
      12,
    );
  });

  // 547,581 years (275760 - -271821) from 04-19 -271821 to 04-19 275760.
  // Days: 200,000,001 (native Temporal: first date until last date). 200,000,001 = 7 * 28,571,428 + 5.
  // Months: 547,581 * 12 + 4 = 6,570,976, then 08-19 to 09-13 is 25 of August 19 to September 19's 31 days.
  // Years: 04-19 275760 to 09-13 is 11 + 31 + 30 + 31 + 31 + 13 = 147 days of 365 (the year to 275761-04-19).
  it.each`
    unit       | expected
    ${"day"}   | ${200_000_001}
    ${"week"}  | ${28_571_428 + 5 / 7}
    ${"month"} | ${6_570_976 + 25 / 31}
    ${"year"}  | ${547_581 + 147 / 365}
  `("measures the whole range in $unit", ({ unit, expected }) => {
    expect(intervalLengthDate(MIN, MAX, unit)).toBeCloseTo(expected, 8);
  });

  // Gregorian-structured calendars share the Gregorian months and leap years.
  it.each`
    calendar
    ${"gregory"}
    ${"japanese"}
    ${"buddhist"}
    ${"roc"}
  `("measures a month at the last date in $calendar", ({ calendar }) => {
    expect(
      intervalLengthDate(
        `+275760-09-12[u-ca=${calendar}]`,
        `${MAX}[u-ca=${calendar}]`,
        "month",
      ),
    ).toBeCloseTo(1 / 30, 12);
  });

  // Days and weeks are calendar-independent. A month or year needs the next boundary, which
  // hebrew and chinese cannot build past the last date.
  it.each`
    calendar
    ${"hebrew"}
    ${"chinese"}
  `(
    "returns days and weeks, and null months, at the last date in $calendar",
    ({ calendar }) => {
      const start = `+275760-09-12[u-ca=${calendar}]`;
      const end = `${MAX}[u-ca=${calendar}]`;
      expect(intervalLengthDate(start, end, "day")).toBe(1);
      expect(intervalLengthDate(start, end, "week")).toBeCloseTo(1 / 7, 12);
      expect(intervalLengthDate(start, end, "month")).toBeNull();
    },
  );

  it.each`
    date
    ${MIN}
    ${MAX}
  `("returns 0 for a zero-length interval at '$date'", ({ date }) => {
    expect(intervalLengthDate(date, date, "month")).toBe(0);
    expect(intervalLengthDate(date, date, "day")).toBe(0);
  });
});

describe("intervalLengthDate lunisolar years take the window shift", () => {
  // In chinese and dangi, 2427-08-30 until 2428-08-25 is P12M7D: 0 whole years, because a year
  // needs 13 months here. The total follows TC39 NudgeToCalendarUnit with the window shift:
  // 361 days to the end, but 2427-08-30 + 1 year is 2428-08-18 (354 days), so the end lies past
  // the window and the count moves to 1. The next window, 2428-08-18 to 2429-08-08, is 355
  // days; the end is 7 days into it: 1 + 7 / 355. Native Temporal gives the same
  // (Duration.total({ unit: "year", relativeTo }) = 1.019718309859155).
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "measures 2427-08-30 to 2428-08-25 in $calendar as 1 + 7 / 355 years",
    ({ calendar }) => {
      expect(
        intervalLengthDate(
          `2427-08-30[u-ca=${calendar}]`,
          `2428-08-25[u-ca=${calendar}]`,
          "year",
        ),
      ).toBeCloseTo(1 + 7 / 355, 12);
    },
  );
});
