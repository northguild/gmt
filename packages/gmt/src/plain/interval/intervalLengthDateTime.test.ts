import { mockTemporalPlainDateTimeFromThrow } from "../../test/mocks";
import { intervalLengthDateTime } from "./intervalLengthDateTime";

describe("intervalLengthDateTime", () => {
  it.each`
    start                    | end                      | unit        | expected
    ${"2024-01-01T23:59:00"} | ${"2024-01-02T00:01:00"} | ${"day"}    | ${2 / 1440}
    ${"2024-01-01T23:59:00"} | ${"2024-01-02T00:01:00"} | ${"minute"} | ${2}
    ${"2024-01-01T10:30:00"} | ${"2024-01-01T12:00:00"} | ${"hour"}   | ${1.5}
    ${"2024-01-01T00:00:00"} | ${"2024-01-08T00:00:00"} | ${"week"}   | ${1}
    ${"2024-02-29T00:00:00"} | ${"2024-03-01T00:00:00"} | ${"day"}    | ${1}
  `(
    "returns $expected $unit for $start to $end",
    ({ start, end, unit, expected }) => {
      expect(intervalLengthDateTime(start, end, unit)).toBeCloseTo(
        expected,
        10,
      );
    },
  );

  it("returns 0 for a zero-length interval", () => {
    expect(
      intervalLengthDateTime(
        "2024-01-01T05:00:00",
        "2024-01-01T05:00:00",
        "day",
      ),
    ).toBe(0);
  });

  it("distinguishes from intervalCountDateTime on the 23:59->00:01 case", () => {
    // intervalCountDateTime reports 2 day boundaries crossed; intervalLengthDateTime reports
    // the true ~0.0014-day elapsed duration.
    const length = intervalLengthDateTime(
      "2024-01-01T23:59:00",
      "2024-01-02T00:01:00",
      "day",
    );
    expect(length).toBeCloseTo(0.001388888888888889, 12);
  });

  it.each`
    start                    | end                      | unit
    ${"invalid"}             | ${"2024-01-02T00:00:00"} | ${"day"}
    ${"2024-01-01T00:00:00"} | ${"invalid"}             | ${"day"}
    ${"2024-01-02T00:00:00"} | ${"2024-01-01T00:00:00"} | ${"day"}
    ${"2024-01-01T00:00:00"} | ${"2024-01-02T00:00:00"} | ${"invalid"}
  `(
    "returns null for invalid $start, $end, or $unit",
    ({ start, end, unit }) => {
      expect(intervalLengthDateTime(start, end, unit)).toBeNull();
    },
  );

  it.each`
    start   | end                      | unit
    ${123}  | ${"2024-01-02T00:00:00"} | ${"day"}
    ${null} | ${"2024-01-02T00:00:00"} | ${"day"}
  `("returns null for wrong-type start $start", ({ start, end, unit }) => {
    expect(intervalLengthDateTime(start as never, end, unit)).toBeNull();
  });

  it("returns null when Temporal.PlainDateTime.from throws", () => {
    mockTemporalPlainDateTimeFromThrow();
    expect(
      intervalLengthDateTime(
        "2024-01-01T00:00:00",
        "2024-01-02T00:00:00",
        "day",
      ),
    ).toBeNull();
  });
});

describe("intervalLengthDateTime at the edges of the PlainDateTime range", () => {
  // The first representable value is a nanosecond after midnight on -271821-04-19, and the last
  // is one nanosecond before midnight on +275760-09-13.
  const FIRST = "-271821-04-19T00:00:00.000000001";
  const LAST = "+275760-09-13T23:59:59.999999999";

  // One calendar day at each end. April has 30 days (window 04-19 to 05-19) and the year from
  // 04-19 holds 29 February -271820, a leap year: 366 days. September has 30 days (window 09-12 to
  // 10-12) and the year to 275761-09-12 holds February 275761, not a leap year: 365 days.
  const DAY_BEFORE_LAST = "+275760-09-12T23:59:59.999999999";
  it.each`
    start              | end                                   | unit       | expected
    ${FIRST}           | ${"-271821-04-20T00:00:00.000000001"} | ${"day"}   | ${1}
    ${FIRST}           | ${"-271821-04-20T00:00:00.000000001"} | ${"hour"}  | ${24}
    ${FIRST}           | ${"-271821-04-20T00:00:00.000000001"} | ${"week"}  | ${1 / 7}
    ${FIRST}           | ${"-271821-04-20T00:00:00.000000001"} | ${"month"} | ${1 / 30}
    ${FIRST}           | ${"-271821-04-20T00:00:00.000000001"} | ${"year"}  | ${1 / 366}
    ${DAY_BEFORE_LAST} | ${LAST}                               | ${"day"}   | ${1}
    ${DAY_BEFORE_LAST} | ${LAST}                               | ${"hour"}  | ${24}
    ${DAY_BEFORE_LAST} | ${LAST}                               | ${"week"}  | ${1 / 7}
    ${DAY_BEFORE_LAST} | ${LAST}                               | ${"month"} | ${1 / 30}
    ${DAY_BEFORE_LAST} | ${LAST}                               | ${"year"}  | ${1 / 365}
  `(
    "returns $expected $unit from '$start' to '$end'",
    ({ start, end, unit, expected }) => {
      expect(intervalLengthDateTime(start, end, unit)).toBeCloseTo(
        expected,
        12,
      );
    },
  );

  it("returns 1 nanosecond from the first date-time to the next", () => {
    expect(
      intervalLengthDateTime(
        FIRST,
        "-271821-04-19T00:00:00.000000002",
        "nanosecond",
      ),
    ).toBe(1);
  });

  it("returns 999999999 nanoseconds within the last second", () => {
    expect(
      intervalLengthDateTime("+275760-09-13T23:59:59", LAST, "nanosecond"),
    ).toBe(999_999_999);
  });

  // 10:00 to 09:00 next day is 23 hours, no calendar day: 23 / 24 of a day.
  it("measures a day from a start whose time is later than the end's", () => {
    expect(
      intervalLengthDateTime(
        "+275760-09-12T10:00:00",
        "+275760-09-13T09:00:00",
        "day",
      ),
    ).toBeCloseTo(23 / 24, 12);
  });

  it.each`
    value
    ${FIRST}
    ${LAST}
  `("returns 0 for a zero-length interval at '$value'", ({ value }) => {
    expect(intervalLengthDateTime(value, value, "month")).toBe(0);
  });
});
