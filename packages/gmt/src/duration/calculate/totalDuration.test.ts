import { Temporal } from "../../internal/temporal";
import { totalDuration } from "./totalDuration";

describe("totalDuration", () => {
  // The three calendar units are absent here: they require relativeTo even on this
  // day/time-only input, and are covered by their own table below.
  it.each`
    unit              | expected
    ${"days"}         | ${1.1041666666666667}
    ${"hours"}        | ${26.5}
    ${"minutes"}      | ${1590}
    ${"seconds"}      | ${95400}
    ${"milliseconds"} | ${95400000}
    ${"microseconds"} | ${95400000000}
    ${"nanoseconds"}  | ${95400000000000}
  `(
    "totals P1DT2H30M as $expected in $unit without a relativeTo anchor",
    ({ unit, expected }) => {
      expect(totalDuration("P1DT2H30M", unit)).toBe(expected);
    },
  );

  it.each`
    unit              | expected
    ${"years"}        | ${1.2307077625570777}
    ${"months"}       | ${14.813172043010752}
    ${"weeks"}        | ${64.31547619047619}
    ${"days"}         | ${450.2083333333333}
    ${"hours"}        | ${10805}
    ${"minutes"}      | ${648300}
    ${"seconds"}      | ${38898000}
    ${"milliseconds"} | ${38898000000}
    ${"microseconds"} | ${38898000000000}
    ${"nanoseconds"}  | ${38898000000000000}
  `(
    "totals P1Y2M3W4DT5H as $expected in $unit relativeTo 2024-01-01",
    ({ unit, expected }) => {
      expect(
        totalDuration("P1Y2M3W4DT5H", unit, { relativeTo: "2024-01-01" }),
      ).toBe(expected);
    },
  );

  // The requested unit alone forces relativeTo: "weeks" is a calendar quantity to Temporal
  // even when the duration being measured has no calendar component at all.
  it.each`
    value          | unit
    ${"P1DT2H30M"} | ${"years"}
    ${"P1DT2H30M"} | ${"months"}
    ${"P1DT2H30M"} | ${"weeks"}
    ${"PT36H"}     | ${"weeks"}
    ${"PT0S"}      | ${"months"}
  `(
    "returns null totalling day/time-only $value into the calendar unit $unit without relativeTo",
    ({ value, unit }) => {
      expect(totalDuration(value, unit)).toBeNull();
    },
  );

  // The other half of the rule: a calendar component already in the input forces relativeTo
  // for every requested unit, including time units that need no anchor on their own.
  it.each`
    value     | unit
    ${"P1Y"}  | ${"days"}
    ${"P1M"}  | ${"days"}
    ${"P1M"}  | ${"hours"}
    ${"P1W"}  | ${"days"}
    ${"P1W"}  | ${"hours"}
    ${"-P1M"} | ${"seconds"}
  `(
    "returns null totalling calendar-unit $value into $unit without relativeTo",
    ({ value, unit }) => {
      expect(totalDuration(value, unit)).toBeNull();
    },
  );

  it.each`
    value     | unit        | relativeTo      | expected
    ${"P1M"}  | ${"days"}   | ${"2024-01-01"} | ${31}
    ${"P1M"}  | ${"days"}   | ${"2024-02-01"} | ${29}
    ${"P1M"}  | ${"days"}   | ${"2023-02-01"} | ${28}
    ${"P1M"}  | ${"days"}   | ${"2024-04-01"} | ${30}
    ${"-P1M"} | ${"days"}   | ${"2024-03-01"} | ${-29}
    ${"P1W"}  | ${"days"}   | ${"2024-01-01"} | ${7}
    ${"P1W"}  | ${"hours"}  | ${"2024-01-01"} | ${168}
    ${"P1Y"}  | ${"months"} | ${"2024-01-01"} | ${12}
  `(
    "totals $value as $expected in $unit relativeTo $relativeTo",
    ({ value, unit, relativeTo, expected }) => {
      expect(totalDuration(value, unit, { relativeTo })).toBe(expected);
    },
  );

  // relativeTo accepts an RFC 9557 calendar-annotated string (ISO digits, as convertDateToCalendar
  // and convertZonedToCalendar write it). Expected: native Temporal, Chromium 153.0.8010.12.
  it.each`
    value    | unit       | relativeTo                                                    | expected | note
    ${"P1Y"} | ${"days"}  | ${"2024-02-24[u-ca=hebrew]"}                                  | ${385}   | ${"Hebrew leap year 5784"}
    ${"P1M"} | ${"days"}  | ${"2025-01-15[u-ca=hebrew]"}                                  | ${29}    | ${"Tevet, a 29-day Hebrew month"}
    ${"P1M"} | ${"days"}  | ${"-001737-10-16[u-ca=hebrew]"}                               | ${30}    | ${"ISO -1737-10-16 is Heshvan 2024 (30 days)"}
    ${"P1M"} | ${"days"}  | ${"2024-02-10[!u-ca=hebrew]"}                                 | ${30}    | ${"critical flag"}
    ${"P1M"} | ${"days"}  | ${"5784-06-01[u-ca=HEBREW]"}                                  | ${29}    | ${"upper-case calendar id; ISO year 5784"}
    ${"P1M"} | ${"days"}  | ${"0006-02-01[!u-ca=japanese]"}                               | ${28}    | ${"critical flag, era calendar; ISO year 6 is not leap"}
    ${"P1M"} | ${"days"}  | ${"2024-02-10[u-ca=coptic]"}                                  | ${30}    | ${"Amshir, a 30-day Coptic month"}
    ${"P1M"} | ${"days"}  | ${"2024-02-10T00:00:00+00:00[UTC][u-ca=hebrew]"}              | ${30}    | ${"zoned, RFC 9557 order"}
    ${"P1D"} | ${"hours"} | ${"2024-03-10T00:00:00-05:00[America/New_York][u-ca=hebrew]"} | ${23}    | ${"zoned calendar string keeps the spring-forward day"}
    ${"P1M"} | ${"days"}  | ${"5784-06-01T00:00:00[u-ca=hebrew]"}                         | ${29}    | ${"PlainDateTime string: Temporal reads its date"}
  `(
    "totals $value as $expected in $unit relativeTo calendar-annotated $relativeTo ($note)",
    ({ value, unit, relativeTo, expected }) => {
      expect(totalDuration(value, unit, { relativeTo })).toBe(expected);
    },
  );

  // A calendar-annotated relativeTo follows Temporal's ISO grammar and must name a supported
  // calendar. Native Temporal (Chromium 153) throws for every row but the unsupported calendar,
  // which GMT does not support.
  it.each`
    relativeTo                                       | reason
    ${"5784-06-01[U-CA=hebrew]"}                     | ${"upper-case key"}
    ${"2024-02-10[u-ca=hebrew][foo=bar]"}            | ${"an elective unknown annotation beside the calendar"}
    ${"2024-01-01T00:00:00+00:00[UTC][x=T123460Z]"}  | ${"an elective annotation after the zone"}
    ${"2024-01-01T00:00:00+00:00[UTC][foo=bar]"}     | ${"an elective annotation without a calendar"}
    ${"2024-02-10[!foo=bar][u-ca=hebrew]"}           | ${"unknown critical annotation"}
    ${"2024-02-10[u-ca=hebrew][!u-ca=roc]"}          | ${"critical second calendar annotation"}
    ${"2024-02-10T00:00:00Z[u-ca=hebrew]"}           | ${"UTC designator without a time zone annotation"}
    ${"2024-02-10T00:00:00+00:00[u-ca=hebrew][UTC]"} | ${"calendar before zone (not RFC 9557)"}
    ${"2024-02-10[u-ca=islamic-rgsa]"}               | ${"calendar GMT does not support"}
    ${"0006-02-01[u-ca=japanese;era=reiwa]"}         | ${"';era=' is not RFC 9557 syntax"}
    ${"2024-02-10[UTC][u-ca=hebrew]"}                | ${"date-only zoned string (strict extended shape)"}
    ${"20240210[u-ca=hebrew]"}                       | ${"basic date (strict extended shape)"}
  `(
    "returns null when relativeTo $relativeTo is rejected ($reason)",
    ({ relativeTo }) => {
      expect(totalDuration("P1M", "days", { relativeTo })).toBeNull();
    },
  );

  // Temporal's ParseISODateTime clamps a second of 60 to 59, in every spelling its grammar accepts.
  it.each`
    relativeTo                          | reason
    ${"2016-12-31T23:59:60+00:00[UTC]"} | ${"zoned, uppercase T"}
    ${"2016-12-31t23:59:60+00:00[UTC]"} | ${"zoned, lowercase t"}
    ${"2016-12-31 23:59:60+00:00[UTC]"} | ${"zoned, space separator"}
    ${"20161231T235960Z[UTC]"}          | ${"zoned, basic format"}
    ${"2016-12-31T23:59:60"}            | ${"PlainDateTime, no designator"}
    ${"2016-12-31t235960.5"}            | ${"PlainDateTime, basic with fraction"}
  `(
    "returns null for a leap-second relativeTo $relativeTo ($reason)",
    ({ relativeTo }) => {
      expect(totalDuration("PT1H", "seconds", { relativeTo })).toBeNull();
    },
  );

  it("returns null when a calendar-annotated relativeTo is malformed", () => {
    expect(
      totalDuration("P1M", "days", { relativeTo: "2024-14-01[u-ca=hebrew]" }),
    ).toBeNull();
  });

  // A zoned relativeTo string resolves with disambiguation "compatible" and offset "reject"
  // (GetTemporalRelativeToOption): ambiguous 01:30 takes the earlier (EDT) instant, from which
  // a day is 25 hours; a mismatched offset is rejected.
  it.each`
    relativeTo                                       | expected | note
    ${"2024-11-03T01:30[America/New_York]"}          | ${25}    | ${"ambiguous, compatible takes earlier EDT"}
    ${"2024-11-03T01:30-05:00[America/New_York]"}    | ${24}    | ${"explicit later EST offset"}
    ${"2024-03-10T00:00:00-04:00[America/New_York]"} | ${null}  | ${"offset does not match zone, rejected"}
  `(
    "totals P1D as $expected hours relativeTo $relativeTo ($note)",
    ({ relativeTo, expected }) => {
      expect(totalDuration("P1D", "hours", { relativeTo })).toBe(expected);
    },
  );

  // relativeTo is not inert on day/time units: anchored to a zoned instant it resolves real
  // elapsed time, so a calendar day across a DST transition is not 24 hours.
  it.each`
    relativeTo                                       | expected | note
    ${"2024-03-10T00:00:00-05:00[America/New_York]"} | ${23}    | ${"spring-forward"}
    ${"2024-11-03T00:00:00-04:00[America/New_York]"} | ${25}    | ${"fall-back"}
    ${"2024-03-31T00:00:00+01:00[Europe/Berlin]"}    | ${23}    | ${"spring-forward"}
    ${"2024-10-27T00:00:00+02:00[Europe/Berlin]"}    | ${25}    | ${"fall-back"}
    ${"2024-06-15T00:00:00-04:00[America/New_York]"} | ${24}    | ${"no transition"}
  `(
    "totals P1D as $expected hours relativeTo $relativeTo ($note)",
    ({ relativeTo, expected }) => {
      expect(totalDuration("P1D", "hours", { relativeTo })).toBe(expected);
    },
  );

  it.each`
    value       | unit              | expected
    ${"PT36H"}  | ${"days"}         | ${1.5}
    ${"PT1.5S"} | ${"seconds"}      | ${1.5}
    ${"PT1.5S"} | ${"milliseconds"} | ${1500}
    ${"PT1.5S"} | ${"microseconds"} | ${1500000}
    ${"PT1.5S"} | ${"nanoseconds"}  | ${1500000000}
    ${"PT1.5S"} | ${"hours"}        | ${0.0004166666666666667}
  `(
    "totals fractional $value as $expected in $unit",
    ({ value, unit, expected }) => {
      expect(totalDuration(value, unit)).toBe(expected);
    },
  );

  it.each`
    value        | unit         | expected
    ${"-PT90M"}  | ${"minutes"} | ${-90}
    ${"-PT90M"}  | ${"hours"}   | ${-1.5}
    ${"-P1DT2H"} | ${"hours"}   | ${-26}
    ${"-P1D"}    | ${"days"}    | ${-1}
  `(
    "totals negative $value as $expected in $unit",
    ({ value, unit, expected }) => {
      expect(totalDuration(value, unit)).toBe(expected);
    },
  );

  it.each`
    value      | unit         | expected
    ${"PT0S"}  | ${"seconds"} | ${0}
    ${"PT0S"}  | ${"days"}    | ${0}
    ${"P0D"}   | ${"hours"}   | ${0}
    ${"-PT0S"} | ${"seconds"} | ${0}
  `(
    "totals the zero-length duration $value as 0 in $unit",
    ({ value, unit, expected }) => {
      expect(totalDuration(value, unit)).toBe(expected);
    },
  );

  it("returns the same total whether relativeTo is omitted or irrelevant to the unit", () => {
    expect(totalDuration("P1DT2H30M", "minutes")).toBe(1590);
    expect(totalDuration("P1DT2H30M", "minutes", {})).toBe(1590);
    expect(
      totalDuration("P1DT2H30M", "minutes", { relativeTo: "2024-01-01" }),
    ).toBe(1590);
  });

  it.each`
    value               | label
    ${"not a duration"} | ${"'not a duration'"}
    ${""}               | ${"''"}
    ${"P"}              | ${"'P'"}
    ${"2024-03-10"}     | ${"'2024-03-10'"}
    ${null}             | ${"null"}
    ${undefined}        | ${"undefined"}
    ${123}              | ${"123"}
    ${true}             | ${"true"}
    ${[]}               | ${"[]"}
    ${{}}               | ${"{}"}
  `(
    "returns null when value $label is not a valid duration string",
    ({ value }) => {
      expect(totalDuration(value, "hours")).toBeNull();
    },
  );

  it.each`
    unit            | label
    ${"fortnights"} | ${"'fortnights'"}
    ${"fortnight"}  | ${"'fortnight'"}
    ${""}           | ${"''"}
    ${null}         | ${"null"}
    ${undefined}    | ${"undefined"}
    ${123}          | ${"123"}
    ${[]}           | ${"[]"}
    ${{}}           | ${"{}"}
  `(
    "returns null when unit $label is not a valid DateTimeDurationUnit",
    ({ unit }) => {
      expect(totalDuration("P1DT2H30M", unit)).toBeNull();
    },
  );

  it.each`
    relativeTo      | label
    ${"not a date"} | ${"'not a date'"}
    ${""}           | ${"''"}
    ${"2024-13-45"} | ${"'2024-13-45'"}
    ${123}          | ${"123"}
    ${true}         | ${"true"}
    ${[]}           | ${"[]"}
  `("returns null when relativeTo $label is invalid", ({ relativeTo }) => {
    expect(totalDuration("P1M", "days", { relativeTo })).toBeNull();
  });

  it("never throws on invalid input", () => {
    expect(() =>
      totalDuration("not a duration", "nope" as never, {
        relativeTo: "not a date",
      }),
    ).not.toThrow();
  });
});

describe("totalDuration relative to the last days of the range", () => {
  // Both anchors are max - 3d5h. TC39 NudgeToCalendarUnit totals PT49H over the day from
  // +275760-09-12 local, 2 + 1/24 days; P3D is 72 exact hours. The window's end wall clock is past
  // +275760-09-13T00:00 in a zone ahead of UTC, but its exact time is in range.
  it.each`
    value      | unit       | relativeTo                                            | expected
    ${"PT49H"} | ${"days"}  | ${"+275760-09-10T05:00:00+10:00[Australia/Sydney]"}   | ${2.0416666666666665}
    ${"P3D"}   | ${"hours"} | ${"+275760-09-10T05:00:00+10:00[Australia/Sydney]"}   | ${72}
    ${"PT49H"} | ${"days"}  | ${"+275760-09-10T09:00:00+14:00[Pacific/Kiritimati]"} | ${2.0416666666666665}
  `(
    "totals $value as $expected $unit relative to $relativeTo",
    ({ value, unit, relativeTo, expected }) => {
      expect(totalDuration(value, unit, { relativeTo })).toBe(expected);
    },
  );

  // From max - 2d1h the day window ends 23 hours past the maximum, which
  // GetPossibleEpochNanoseconds rejects in UTC as in every other zone.
  it.each`
    relativeTo
    ${"+275760-09-10T23:00:00+00:00[UTC]"}
    ${"+275760-09-10T23:00:00+00:00[+00:00]"}
    ${"+275760-09-11T00:00:00+01:00[Europe/London]"}
  `(
    "returns null totalling PT49H in days relative to $relativeTo",
    ({ relativeTo }) => {
      expect(totalDuration("PT49H", "days", { relativeTo })).toBeNull();
    },
  );
});

describe("totalDuration relative to the first days of the range", () => {
  // Both anchors are min + 3d. TC39 NudgeToCalendarUnit totals -PT49H over the day back to
  // -271821-04-20 local, -(2 + 1/24) days; that window reaches the minimum's local date
  // -271821-04-19 in a zone behind UTC, whose exact times are in range.
  it.each`
    relativeTo
    ${"-271821-04-22T19:03:58-04:56[America/New_York]"}
    ${"-271821-04-22T13:28:34-10:31[Pacific/Honolulu]"}
  `(
    "totals -PT49H as -2.0416666666666665 days relative to $relativeTo",
    ({ relativeTo }) => {
      expect(totalDuration("-PT49H", "days", { relativeTo })).toBe(
        -2.0416666666666665,
      );
    },
  );
});

// S7: a non-ISO calendar `relativeTo` follows TC39 Duration#total with a plain relativeTo.
// Values: Chromium 153 native `Duration.from(d).total({ unit, relativeTo: PlainDate })`; null
// where Chromium throws.
describe("totalDuration with a non-ISO calendar relativeTo (CORE-6)", () => {
  it.each`
    duration  | unit        | relativeTo                      | expected | reason
    ${"P40D"} | ${"months"} | ${"+275760-07-20[u-ca=hebrew]"} | ${null}  | ${"range limit: the 1-month window after the first month passes the maximum"}
    ${"P1M"}  | ${"days"}   | ${"+275760-07-06[u-ca=hebrew]"} | ${30}    | ${"range limit control: M07 of 279517 has 30 days"}
    ${"P30D"} | ${"months"} | ${"2023-08-31[u-ca=buddhist]"}  | ${1}     | ${"month-end overshoot: the window Aug 31 to Sep 30 ends exactly on the target"}
    ${"P30D"} | ${"months"} | ${"2023-08-31[u-ca=gregory]"}   | ${1}     | ${"month-end overshoot gregory (Chromium 153)"}
    ${"P1M"}  | ${"days"}   | ${"1000-02-01[u-ca=buddhist]"}  | ${28}    | ${"proleptic buddhist: ISO 1000 is not a leap year"}
    ${"P1Y"}  | ${"days"}   | ${"1000-03-01[u-ca=buddhist]"}  | ${365}   | ${"proleptic buddhist: no Feb 29 in ISO 1000"}
    ${"P1M"}  | ${"days"}   | ${"-100000-01-01[u-ca=hebrew]"} | ${29}    | ${"hebrew year <= 0: M06 has 29 days"}
    ${"P1Y"}  | ${"days"}   | ${"-100000-01-01[u-ca=hebrew]"} | ${355}   | ${"hebrew year <= 0: a 355-day year from M06-23"}
    ${"P1M"}  | ${"days"}   | ${"-003761-09-01[u-ca=hebrew]"} | ${30}    | ${"hebrew year 0: M01 has 30 days"}
  `(
    "returns $expected for $duration in $unit relative to $relativeTo ($reason)",
    ({ duration, unit, relativeTo, expected }) => {
      expect(totalDuration(duration, unit, { relativeTo })).toBe(expected);
    },
  );

  // Temporal §13.17 GetTemporalUnitValuedOption: a singular unit name is the same unit as its plural.
  // P1DT2H30M is 26.5 hours: 1590 minutes, 95400 seconds, 26.5 / 24 days.
  it.each`
    unit             | expected
    ${"day"}         | ${26.5 / 24}
    ${"hour"}        | ${26.5}
    ${"minute"}      | ${1590}
    ${"second"}      | ${95400}
    ${"millisecond"} | ${95400000}
  `(
    "totals P1DT2H30M as $expected in singular unit $unit",
    ({ unit, expected }) => {
      expect(totalDuration("P1DT2H30M", unit)).toBe(expected);
    },
  );
});

// `relativeTo` is a string (AGENTS.md Core Rule 2). Temporal would clamp the day of a property
// bag (`{ year: 2024, month: 2, day: 30 }` is 29 February, so P1M is 29 days), where the string
// "2024-02-30" is not a date.
describe("totalDuration with a relativeTo that is not a string", () => {
  it.each`
    relativeTo                                            | label
    ${{ year: 2024, month: 2, day: 30 }}                  | ${"a bag with a day to clamp"}
    ${{ year: 2024, month: 13, day: 1 }}                  | ${"a bag with month 13"}
    ${{ year: "2024", month: 2, day: 1 }}                 | ${"a bag with a string field"}
    ${Temporal.PlainDateTime.from("2024-02-01T00:00:00")} | ${"a Temporal.PlainDateTime"}
  `("returns null for $label", ({ relativeTo }) => {
    expect(totalDuration("P1M", "days", { relativeTo })).toBeNull();
  });

  it("still reads the string 2024-02-01 (P1M is 29 days)", () => {
    expect(totalDuration("P1M", "days", { relativeTo: "2024-02-01" })).toBe(29);
  });

  it("totals a chinese leap month's 29 days", () => {
    expect(
      totalDuration("P1M", "days", { relativeTo: "1917-03-23[u-ca=chinese]" }),
    ).toBe(29);
  });
});

// Expected values: native Temporal (V8, ICU4X), Node v26.12.1 with --harmony-temporal.
describe("totalDuration relative to a chinese or dangi date", () => {
  it.each`
    label                                        | duration | relativeTo                                                  | expected
    ${"a chinese 30-day month"}                  | ${"P1M"} | ${"1917-02-01[u-ca=chinese]"}                               | ${30}
    ${"the chinese leap year from a leap month"} | ${"P1Y"} | ${"1917-03-23[u-ca=chinese]"}                               | ${355}
    ${"a dangi leap-year month"}                 | ${"P1M"} | ${"2017-06-01[u-ca=dangi]"}                                 | ${29}
    ${"a dangi 30-day month"}                    | ${"P1M"} | ${"2017-05-01[u-ca=dangi]"}                                 | ${30}
    ${"a dangi 384-day year"}                    | ${"P1Y"} | ${"2017-03-23[u-ca=dangi]"}                                 | ${384}
    ${"a chinese month, zoned"}                  | ${"P1M"} | ${"1917-03-23T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]"} | ${29}
    ${"a dangi month, zoned"}                    | ${"P1M"} | ${"2017-06-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]"}      | ${29}
  `(
    "totals $duration in days relative to $relativeTo: $label",
    ({ duration, relativeTo, expected }) => {
      expect(totalDuration(duration, "days", { relativeTo })).toBe(expected);
    },
  );
});

// Expected values: native Temporal (V8, ICU4X), Node v26.12.1 with --harmony-temporal.
describe("totalDuration relative to a chinese or dangi date at the range limits", () => {
  it.each`
    label                                               | duration    | relativeTo                       | expected
    ${"a six-digit negative chinese year"}              | ${"P1M"}    | ${"-000100-03-01[u-ca=chinese]"} | ${30}
    ${"a six-digit negative dangi year"}                | ${"P1M"}    | ${"-000100-03-01[u-ca=dangi]"}   | ${30}
    ${"hours past the last instant, chinese"}           | ${"PT36H"}  | ${"+275760-09-12[u-ca=chinese]"} | ${1.5}
    ${"hours past the last instant, dangi"}             | ${"PT36H"}  | ${"+275760-09-12[u-ca=dangi]"}   | ${1.5}
    ${"negative hours before the first instant"}        | ${"-PT12H"} | ${"-271821-04-20[u-ca=chinese]"} | ${-0.5}
    ${"negative hours before the first instant, dangi"} | ${"-PT12H"} | ${"-271821-04-20[u-ca=dangi]"}   | ${-0.5}
  `(
    "totals $duration in days relative to $relativeTo: $label",
    ({ duration, relativeTo, expected }) => {
      expect(totalDuration(duration, "days", { relativeTo })).toBe(expected);
    },
  );
});

// Expected values: native Temporal (V8, ICU4X), Node v26.12.1, identical to the iso8601 calendar.
// TC39 builds the end with CalendarDateAdd and needs both ends inside ISODateTimeWithinLimits, so
// a plain relativeTo at the range limit returns null where the end falls outside, in every unit.
describe("totalDuration relative to a chinese or dangi date whose end is out of range", () => {
  it.each`
    calendar     | duration    | unit       | date               | expected
    ${"chinese"} | ${"P1D"}    | ${"days"}  | ${"+275760-09-13"} | ${null}
    ${"dangi"}   | ${"P1D"}    | ${"days"}  | ${"+275760-09-13"} | ${null}
    ${"chinese"} | ${"-P1D"}   | ${"days"}  | ${"-271821-04-19"} | ${null}
    ${"dangi"}   | ${"-P1D"}   | ${"days"}  | ${"-271821-04-19"} | ${null}
    ${"chinese"} | ${"P1D"}    | ${"hours"} | ${"+275760-09-13"} | ${null}
    ${"dangi"}   | ${"P1D"}    | ${"hours"} | ${"+275760-09-13"} | ${null}
    ${"chinese"} | ${"PT12H"}  | ${"days"}  | ${"-271821-04-19"} | ${null}
    ${"dangi"}   | ${"PT12H"}  | ${"days"}  | ${"-271821-04-19"} | ${null}
    ${"chinese"} | ${"P1W"}    | ${"days"}  | ${"+275760-09-10"} | ${null}
    ${"dangi"}   | ${"P1W"}    | ${"days"}  | ${"+275760-09-10"} | ${null}
    ${"chinese"} | ${"-PT36H"} | ${"days"}  | ${"-271821-04-20"} | ${null}
    ${"chinese"} | ${"PT1H"}   | ${"days"}  | ${"+275760-09-13"} | ${1 / 24}
    ${"dangi"}   | ${"PT0S"}   | ${"days"}  | ${"-271821-04-19"} | ${0}
  `(
    "totals $duration in $unit relative to $date in $calendar as $expected",
    ({ calendar, duration, unit, date, expected }) => {
      expect(
        totalDuration(duration, unit, {
          relativeTo: `${date}[u-ca=${calendar}]`,
        }),
      ).toBe(expected);
    },
  );
});
