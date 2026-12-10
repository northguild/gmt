import { normalizeDuration } from "./normalizeDuration";

describe("normalizeDuration", () => {
  it.each`
    value       | expected
    ${"PT90M"}  | ${"PT90M"}
    ${"PT36H"}  | ${"PT36H"}
    ${"PT0S"}   | ${"PT0S"}
    ${"P1D"}    | ${"P1D"}
    ${"-PT90M"} | ${"-PT90M"}
    ${"PT130S"} | ${"PT130S"}
  `(
    "defaults to largestUnit auto, reformatting $value to $expected",
    ({ value, expected }) => {
      expect(normalizeDuration(value)).toBe(expected);
    },
  );

  // "auto" resolves to the duration's own largest non-zero unit (DefaultTemporalLargestUnit)
  // and balances up to it, so smaller units are promoted when a larger one is present.
  it.each`
    value        | expected
    ${"P1DT25H"} | ${"P2DT1H"}
    ${"PT1H90M"} | ${"PT2H30M"}
  `(
    "promotes $value to $expected under largestUnit auto, since a larger unit is present",
    ({ value, expected }) => {
      expect(normalizeDuration(value)).toBe(expected);
    },
  );

  it.each`
    value       | largestUnit | expected
    ${"PT90M"}  | ${"hour"}   | ${"PT1H30M"}
    ${"PT90M"}  | ${"minute"} | ${"PT90M"}
    ${"P1DT2H"} | ${"day"}    | ${"P1DT2H"}
    ${"P1DT2H"} | ${"hour"}   | ${"PT26H"}
  `(
    "rebalances $value to $expected with largestUnit $largestUnit",
    ({ value, largestUnit, expected }) => {
      expect(normalizeDuration(value, { largestUnit })).toBe(expected);
    },
  );

  it.each`
    roundingMode    | expected
    ${"ceil"}       | ${"PT2M"}
    ${"floor"}      | ${"PT1M"}
    ${"trunc"}      | ${"PT1M"}
    ${"halfExpand"} | ${"PT2M"}
    ${"halfCeil"}   | ${"PT2M"}
    ${"halfFloor"}  | ${"PT1M"}
    ${"halfTrunc"}  | ${"PT1M"}
    ${"halfEven"}   | ${"PT2M"}
    ${"expand"}     | ${"PT2M"}
  `(
    "rounds PT1M30S to $expected with smallestUnit minute and roundingMode $roundingMode",
    ({ roundingMode, expected }) => {
      expect(
        normalizeDuration("PT1M30S", { smallestUnit: "minute", roundingMode }),
      ).toBe(expected);
    },
  );

  it.each`
    value       | smallestUnit     | roundingIncrement | expected
    ${"PT45M"}  | ${"minute"}      | ${30}             | ${"PT60M"}
    ${"PT45M"}  | ${"minute"}      | ${7}              | ${""}
    ${"PT45M"}  | ${"hour"}        | ${1}              | ${"PT1H"}
    ${"P10D"}   | ${"day"}         | ${7}              | ${"P7D"}
    ${"PT2H"}   | ${"minute"}      | ${60}             | ${""}
    ${"PT48H"}  | ${"hour"}        | ${24}             | ${""}
    ${"PT1S"}   | ${"millisecond"} | ${1000}           | ${""}
    ${"PT1.3S"} | ${"millisecond"} | ${500}            | ${"PT1.5S"}
  `(
    "applies roundingIncrement $roundingIncrement to $value with smallestUnit $smallestUnit -> '$expected'",
    ({ value, smallestUnit, roundingIncrement, expected }) => {
      expect(
        normalizeDuration(value, { smallestUnit, roundingIncrement }),
      ).toBe(expected);
    },
  );

  // Temporal.Duration.prototype.round: a date-unit smallestUnit with roundingIncrement > 1 is
  // rejected unless largestUnit is that same unit ("auto" resolves to the largest present unit).
  it.each`
    value      | smallestUnit | largestUnit  | roundingIncrement | expected
    ${"P1Y7M"} | ${"month"}   | ${undefined} | ${5}              | ${""}
    ${"P10D"}  | ${"day"}     | ${"week"}    | ${2}              | ${""}
    ${"P11D"}  | ${"day"}     | ${"day"}     | ${2}              | ${"P12D"}
  `(
    "applies date-unit roundingIncrement $roundingIncrement to $value (smallestUnit $smallestUnit, largestUnit $largestUnit) -> '$expected'",
    ({ value, smallestUnit, largestUnit, roundingIncrement, expected }) => {
      expect(
        normalizeDuration(value, {
          smallestUnit,
          largestUnit,
          roundingIncrement,
          relativeTo: "2024-01-31",
        }),
      ).toBe(expected);
    },
  );

  // A zoned relativeTo string resolves with disambiguation "compatible" and offset "reject"
  // (GetTemporalRelativeToOption): 01:30 on the New York fall-back day is ambiguous and takes
  // the earlier (EDT) instant, from which a day is 25 hours; a mismatched offset is rejected.
  it.each`
    relativeTo                                       | expected    | note
    ${"2024-11-03T01:30[America/New_York]"}          | ${"P1D"}    | ${"ambiguous, compatible takes earlier EDT"}
    ${"2024-11-03T01:30-05:00[America/New_York]"}    | ${"P1DT1H"} | ${"explicit later EST offset"}
    ${"2024-03-10T00:00:00-04:00[America/New_York]"} | ${""}       | ${"offset does not match zone, rejected"}
  `(
    "rebalances PT25H to '$expected' with largestUnit day relativeTo $relativeTo ($note)",
    ({ relativeTo, expected }) => {
      expect(
        normalizeDuration("PT25H", { largestUnit: "day", relativeTo }),
      ).toBe(expected);
    },
  );

  it("rebalances using smallestUnit alone, with no explicit largestUnit", () => {
    expect(normalizeDuration("PT90M30S", { smallestUnit: "minute" })).toBe(
      "PT91M",
    );
  });

  it.each`
    value     | smallestUnit | expected
    ${"PT1H"} | ${"hour"}    | ${"PT1H"}
    ${"P1D"}  | ${"day"}     | ${"P1D"}
  `(
    "smallestUnit $smallestUnit has no effect on $value, still succeeds as $expected",
    ({ value, smallestUnit, expected }) => {
      expect(normalizeDuration(value, { smallestUnit })).toBe(expected);
    },
  );

  it("falls back to the largestUnit auto default when only roundingMode is given", () => {
    expect(normalizeDuration("PT90M", { roundingMode: "ceil" })).toBe("PT90M");
  });

  it.each`
    value      | largestUnit | relativeTo      | expected
    ${"P45D"}  | ${"month"}  | ${undefined}    | ${""}
    ${"P45D"}  | ${"month"}  | ${"2024-01-01"} | ${"P1M14D"}
    ${"P400D"} | ${"year"}   | ${"2023-01-01"} | ${"P1Y1M4D"}
    ${"-P45D"} | ${"month"}  | ${"2024-01-01"} | ${"-P1M14D"}
  `(
    "rebalancing $value to largestUnit $largestUnit with relativeTo $relativeTo -> '$expected'",
    ({ value, largestUnit, relativeTo, expected }) => {
      expect(normalizeDuration(value, { largestUnit, relativeTo })).toBe(
        expected,
      );
    },
  );

  // relativeTo accepts an RFC 9557 calendar-annotated PlainDate string (ISO digits). Expected:
  // native Temporal, Chromium 153.0.8010.12.
  it("rebalances relative to an RFC 9557 calendar-annotated PlainDate string (Hebrew leap year)", () => {
    expect(
      normalizeDuration("P400D", {
        largestUnit: "year",
        relativeTo: "2024-02-24[u-ca=hebrew]",
      }),
    ).toBe("P1Y15D");
  });

  it.each`
    value    | options                                             | expected
    ${"P1M"} | ${{}}                                               | ${""}
    ${"P1M"} | ${{ largestUnit: "day" }}                           | ${""}
    ${"P1M"} | ${{ largestUnit: "day", relativeTo: "2024-01-01" }} | ${"P31D"}
  `(
    "input with a calendar unit requires relativeTo even under default auto: $value with $options -> '$expected'",
    ({ value, options, expected }) => {
      expect(normalizeDuration(value, options)).toBe(expected);
    },
  );

  // Temporal's ParseISODateTime clamps a second of 60 to 59 in every spelling its grammar
  // accepts (DateTimeSeparator SP/T/t, basic TimeSpec); GMT rejects a leap-second relativeTo instead.
  it.each`
    relativeTo                          | spelling
    ${"2016-12-31T23:59:60+00:00[UTC]"} | ${"zoned, uppercase T"}
    ${"2016-12-31t23:59:60+00:00[UTC]"} | ${"zoned, lowercase t"}
    ${"20161231T235960Z[UTC]"}          | ${"zoned, basic format"}
    ${"2016-12-31 23:59:60"}            | ${"PlainDateTime, space separator"}
  `(
    "returns an empty string for a leap-second relativeTo $relativeTo ($spelling)",
    ({ relativeTo }) => {
      expect(
        normalizeDuration("PT90M", { largestUnit: "hour", relativeTo }),
      ).toBe("");
    },
  );

  it("returns an empty string for an invalid relativeTo", () => {
    expect(
      normalizeDuration("P45D", {
        largestUnit: "month",
        relativeTo: "not-a-date",
      }),
    ).toBe("");
  });

  it.each`
    invalidValue
    ${"not a duration"}
    ${""}
  `(
    "returns an empty string for invalid value '$invalidValue'",
    ({ invalidValue }) => {
      expect(normalizeDuration(invalidValue)).toBe("");
    },
  );

  it.each`
    value
    ${null}
    ${undefined}
    ${5}
    ${true}
    ${false}
    ${["PT1H"]}
    ${{}}
    ${{ days: 1 }}
  `("returns an empty string for non-string input $value", ({ value }) => {
    expect(normalizeDuration(value as never)).toBe("");
  });
});

describe("normalizeDuration relative to the last days of the range", () => {
  // TC39 Duration#round: PT73H from max - 3d5h is 3 local days and 1 hour; the day after the
  // result starts past +275760-09-13T00:00 local in a zone ahead of UTC, but in range.
  it.each`
    relativeTo                                            | expected
    ${"+275760-09-10T05:00:00+10:00[Australia/Sydney]"}   | ${"P3DT1H"}
    ${"+275760-09-10T09:00:00+14:00[Pacific/Kiritimati]"} | ${"P3DT1H"}
  `(
    "rebalances PT73H to $expected relative to $relativeTo",
    ({ relativeTo, expected }) => {
      expect(
        normalizeDuration("PT73H", { largestUnit: "day", relativeTo }),
      ).toBe(expected);
    },
  );

  // TC39 NudgeToCalendarUnit: rounding to a whole day looks at a day window that ends past the
  // maximum, so Temporal throws — in UTC as in every other zone.
  it.each`
    value      | relativeTo
    ${"PT73H"} | ${"+275760-09-10T05:00:00+10:00[Australia/Sydney]"}
    ${"PT49H"} | ${"+275760-09-10T23:00:00+00:00[UTC]"}
    ${"PT49H"} | ${"+275760-09-10T23:00:00+00:00[+00:00]"}
    ${"PT49H"} | ${"+275760-09-11T00:00:00+01:00[Europe/London]"}
  `(
    "returns an empty string rounding $value to a day relative to $relativeTo",
    ({ value, relativeTo }) => {
      expect(
        normalizeDuration(value, {
          largestUnit: "day",
          smallestUnit: "day",
          relativeTo,
        }),
      ).toBe("");
    },
  );
});

describe("normalizeDuration relative to the first days of the range", () => {
  // TC39 Duration#round: -PT73H back from min + 3d2h is 3 local days and 1 hour; the day before the
  // result reaches the minimum's local date -271821-04-19 in a zone behind UTC, but in range.
  it.each`
    relativeTo
    ${"-271821-04-22T21:03:58-04:56[America/New_York]"}
    ${"-271821-04-22T15:28:34-10:31[Pacific/Honolulu]"}
  `(
    "rebalances -PT73H to -P3DT1H relative to $relativeTo",
    ({ relativeTo }) => {
      expect(
        normalizeDuration("-PT73H", { largestUnit: "day", relativeTo }),
      ).toBe("-P3DT1H");
    },
  );
});

// S7: a non-ISO calendar `relativeTo` follows TC39 Duration#round with a plain relativeTo
// (DifferencePlainDateTimeWithRounding, GetUTCEpochNanoseconds). Values: Chromium 153 native
// `Duration.from(d).round({ largestUnit, relativeTo: PlainDate })`.
describe("normalizeDuration with a non-ISO calendar relativeTo (CORE-6)", () => {
  it.each`
    duration  | relativeTo                      | expected    | reason
    ${"P40D"} | ${"+275760-07-20[u-ca=hebrew]"} | ${"P1M10D"} | ${"range limit: 1 month then 10 days, just before the maximum"}
    ${"P30D"} | ${"2023-08-31[u-ca=buddhist]"}  | ${"P30D"}   | ${"month-end overshoot: Aug 31 + 1 month is Sep 31, past Sep 30"}
    ${"P40D"} | ${"1000-01-15[u-ca=buddhist]"}  | ${"P1M9D"}  | ${"proleptic buddhist: ISO 1000-01-15 + 1 month is Feb 15"}
    ${"P40D"} | ${"-100000-01-01[u-ca=hebrew]"} | ${"P1M11D"} | ${"hebrew year <= 0: M06 has 29 days"}
  `(
    "normalizes $duration to $expected in months relative to $relativeTo ($reason)",
    ({ duration, relativeTo, expected }) => {
      expect(
        normalizeDuration(duration, { largestUnit: "months", relativeTo }),
      ).toBe(expected);
    },
  );
});

describe("normalizeDuration with a relativeTo that is not a string", () => {
  it.each`
    relativeTo                           | label
    ${{ year: 2023, month: 2, day: 31 }} | ${"a bag with a day to clamp"}
    ${{ year: 2023, month: 2, day: 1 }}  | ${"a valid bag"}
  `("returns '' for $label", ({ relativeTo }) => {
    expect(
      normalizeDuration("P45D", { largestUnit: "month", relativeTo }),
    ).toBe("");
  });

  it("balances P13M into a chinese leap year's P1Y", () => {
    expect(
      normalizeDuration("P13M", {
        largestUnit: "year",
        relativeTo: "1917-01-23[u-ca=chinese]",
      }),
    ).toBe("P1Y");
  });
});

// Expected values: native Temporal (V8, ICU4X), Node v26.12.1 with --harmony-temporal. P13M is a
// whole year only when the year it starts in has 13 months.
describe("normalizeDuration relative to a chinese or dangi date", () => {
  it.each`
    label                           | relativeTo                                             | expected
    ${"a chinese leap year"}        | ${"1917-01-23[u-ca=chinese]"}                          | ${"P1Y"}
    ${"a chinese common year"}      | ${"1918-02-11[u-ca=chinese]"}                          | ${"P1Y1M"}
    ${"a dangi leap year"}          | ${"2017-01-28[u-ca=dangi]"}                            | ${"P1Y"}
    ${"a dangi common year"}        | ${"2018-02-16[u-ca=dangi]"}                            | ${"P1Y1M"}
    ${"a dangi leap year, zoned"}   | ${"2017-01-28T00:00:00+09:00[Asia/Seoul][u-ca=dangi]"} | ${"P1Y"}
    ${"a dangi common year, zoned"} | ${"2018-02-16T00:00:00+09:00[Asia/Seoul][u-ca=dangi]"} | ${"P1Y1M"}
  `(
    "rebalances P13M into years relative to $relativeTo: $label",
    ({ relativeTo, expected }) => {
      expect(
        normalizeDuration("P13M", { largestUnit: "year", relativeTo }),
      ).toBe(expected);
    },
  );
});

// Expected values: native Temporal (V8, ICU4X), Node v26.12.1 with --harmony-temporal.
describe("normalizeDuration relative to a six-digit chinese or dangi year", () => {
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `("balances P45D into months in $calendar year 10000", ({ calendar }) => {
    expect(
      normalizeDuration("P45D", {
        largestUnit: "months",
        relativeTo: `+010000-03-01[u-ca=${calendar}]`,
      }),
    ).toBe("P1M15D");
  });
});

// Expected values: native Temporal (V8, ICU4X), Node v26.12.1, identical to the iso8601 calendar:
// a plain relativeTo whose end is outside the range limits throws, so the result is "".
describe("normalizeDuration relative to a chinese or dangi date whose end is out of range", () => {
  it.each`
    calendar     | duration   | largestUnit | date               | expected
    ${"chinese"} | ${"P1D"}   | ${"hours"}  | ${"+275760-09-13"} | ${""}
    ${"dangi"}   | ${"P1D"}   | ${"hours"}  | ${"+275760-09-13"} | ${""}
    ${"chinese"} | ${"PT48H"} | ${"days"}   | ${"+275760-09-12"} | ${""}
    ${"dangi"}   | ${"PT48H"} | ${"days"}   | ${"+275760-09-12"} | ${""}
    ${"chinese"} | ${"PT36H"} | ${"days"}   | ${"+275760-09-12"} | ${"P1DT12H"}
  `(
    "normalizes $duration to $largestUnit relative to $date in $calendar as '$expected'",
    ({ calendar, duration, largestUnit, date, expected }) => {
      expect(
        normalizeDuration(duration, {
          largestUnit,
          relativeTo: `${date}[u-ca=${calendar}]`,
        }),
      ).toBe(expected);
    },
  );
});
