import { Temporal } from "../../internal/temporal";
import { mockTemporalZonedDateTimeFromThrow } from "../../test/mocks";
import { battleTestTimeZones } from "../../test/timeZoneMatrix";
import { mergeIntervalsZoned } from "./mergeIntervalsZoned";

describe("mergeIntervalsZoned", () => {
  it.each`
    aStart                              | aEnd                                | bStart                              | bEnd                                | expected
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"2024-01-10T00:00:00+00:00[UTC]"} | ${"2024-01-05T00:00:00+00:00[UTC]"} | ${"2024-01-15T00:00:00+00:00[UTC]"} | ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-15T00:00:00+00:00[UTC]" }]}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"2024-01-10T00:00:00+00:00[UTC]"} | ${"2024-01-10T00:00:00+00:00[UTC]"} | ${"2024-01-20T00:00:00+00:00[UTC]"} | ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-20T00:00:00+00:00[UTC]" }]}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"2024-01-05T00:00:00+00:00[UTC]"} | ${"2024-01-10T00:00:00+00:00[UTC]"} | ${"2024-01-15T00:00:00+00:00[UTC]"} | ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-05T00:00:00+00:00[UTC]" }, { start: "2024-01-10T00:00:00+00:00[UTC]", end: "2024-01-15T00:00:00+00:00[UTC]" }]}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"2024-01-05T23:59:59+00:00[UTC]"} | ${"2024-01-06T00:00:00+00:00[UTC]"} | ${"2024-01-10T00:00:00+00:00[UTC]"} | ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-05T23:59:59+00:00[UTC]" }, { start: "2024-01-06T00:00:00+00:00[UTC]", end: "2024-01-10T00:00:00+00:00[UTC]" }]}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"2024-01-20T00:00:00+00:00[UTC]"} | ${"2024-01-05T00:00:00+00:00[UTC]"} | ${"2024-01-10T00:00:00+00:00[UTC]"} | ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-20T00:00:00+00:00[UTC]" }]}
    ${"2024-01-10T00:00:00+00:00[UTC]"} | ${"2024-01-20T00:00:00+00:00[UTC]"} | ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"2024-01-05T00:00:00+00:00[UTC]"} | ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-05T00:00:00+00:00[UTC]" }, { start: "2024-01-10T00:00:00+00:00[UTC]", end: "2024-01-20T00:00:00+00:00[UTC]" }]}
  `(
    "merges [$aStart,$aEnd] and [$bStart,$bEnd] into $expected",
    ({ aStart, aEnd, bStart, bEnd, expected }) => {
      expect(
        mergeIntervalsZoned([
          { start: aStart, end: aEnd },
          { start: bStart, end: bEnd },
        ]),
      ).toEqual(expected);
    },
  );

  it("returns [] for a sparse list whose trailing slot is a hole", () => {
    const first = {
      start: "2024-11-03T00:30:00-04:00[America/New_York]",
      end: "2024-11-03T01:30:00-04:00[America/New_York]",
    };
    const third = {
      start: first.end,
      end: "2024-11-03T01:30:00-05:00[America/New_York]",
    };
    const sparse = [first, third];
    sparse.length = 3;
    expect(mergeIntervalsZoned(sparse)).toEqual([]);
  });

  it("merges intervals across different time zones by instant", () => {
    expect(
      mergeIntervalsZoned([
        {
          start: "2024-01-01T00:00:00+00:00[UTC]",
          end: "2024-01-05T00:00:00+00:00[UTC]",
        },
        {
          start: "2024-01-04T19:00:00-05:00[America/New_York]",
          end: "2024-01-10T00:00:00-05:00[America/New_York]",
        },
      ]),
    ).toEqual([
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00-05:00[America/New_York]",
      },
    ]);
  });

  // Half-open [start, end), as in `mergeIntervals`: touching intervals join, and an empty interval
  // adds no instants — it is absorbed when it touches a run and dropped otherwise.
  it.each`
    intervals                                                                                                                                                                                             | expected                                                                                                                                                                              | reason
    ${[{ start: "2024-01-01T09:00:00+00:00[UTC]", end: "2024-01-01T12:00:00+00:00[UTC]" }, { start: "2024-01-01T12:00:00.000000001+00:00[UTC]", end: "2024-01-01T17:00:00+00:00[UTC]" }]}                 | ${[{ start: "2024-01-01T09:00:00+00:00[UTC]", end: "2024-01-01T12:00:00+00:00[UTC]" }, { start: "2024-01-01T12:00:00.000000001+00:00[UTC]", end: "2024-01-01T17:00:00+00:00[UTC]" }]} | ${"a one-nanosecond gap keeps two runs"}
    ${[{ start: "2024-01-01T12:00:00+00:00[UTC]", end: "2024-01-01T12:00:00+00:00[UTC]" }]}                                                                                                               | ${[]}                                                                                                                                                                                 | ${"a lone empty interval is dropped"}
    ${[{ start: "2024-01-01T09:00:00+00:00[UTC]", end: "2024-01-01T12:00:00+00:00[UTC]" }, { start: "2024-01-01T17:00:00+00:00[UTC]", end: "2024-01-01T17:00:00+00:00[UTC]" }]}                           | ${[{ start: "2024-01-01T09:00:00+00:00[UTC]", end: "2024-01-01T12:00:00+00:00[UTC]" }]}                                                                                               | ${"an empty interval apart from every run is dropped"}
    ${[{ start: "2024-01-01T09:00:00+00:00[UTC]", end: "2024-01-01T12:00:00+00:00[UTC]" }, { start: "2024-01-01T07:00:00-05:00[America/New_York]", end: "2024-01-01T07:00:00-05:00[America/New_York]" }]} | ${[{ start: "2024-01-01T09:00:00+00:00[UTC]", end: "2024-01-01T12:00:00+00:00[UTC]" }]}                                                                                               | ${"an empty interval at a run's end is absorbed, keeping the run's end"}
  `("merges $intervals into $expected ($reason)", ({ intervals, expected }) => {
    expect(mergeIntervalsZoned(intervals)).toEqual(expected);
  });

  it("returns [] for an empty list", () => {
    expect(mergeIntervalsZoned([])).toEqual([]);
  });

  it.each`
    intervals                                                                                                | why
    ${"not-an-array"}                                                                                        | ${"a string, not an array"}
    ${[{ start: "2024-01-10T00:00:00+00:00[UTC]", end: "2024-01-01T00:00:00+00:00[UTC]" }]}                  | ${"an end before the start"}
    ${[{ start: "invalid", end: "2024-01-01T00:00:00+00:00[UTC]" }]}                                         | ${"an unparsable start"}
    ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-10T00:00:00+00:00[UTC]" }, "not-an-object"]} | ${"an entry that is not an object"}
    ${[{ start: "2024-06-30T23:59:60+00:00[UTC]", end: "2024-07-01T00:00:00+00:00[UTC]" }]}                  | ${"a start at second :60"}
    ${[{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-06-30T23:59:60+00:00[UTC]" }]}                  | ${"an end at second :60"}
  `("returns [] for invalid intervals: $why", ({ intervals }) => {
    expect(mergeIntervalsZoned(intervals)).toEqual([]);
  });

  it("proves zone-invariance across battleTestTimeZones for merge intervals", () => {
    const intervals = [
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00+00:00[UTC]",
      },
      {
        start: "2024-01-05T00:00:00+00:00[UTC]",
        end: "2024-01-15T00:00:00+00:00[UTC]",
      },
    ];

    for (const timeZone of battleTestTimeZones) {
      const zonedIntervals = intervals.map(({ start, end }) => ({
        start: Temporal.Instant.from(start)
          .toZonedDateTimeISO(timeZone)
          .toString(),
        end: Temporal.Instant.from(end).toZonedDateTimeISO(timeZone).toString(),
      }));

      const result = mergeIntervalsZoned(zonedIntervals);
      expect(result).not.toBeNull();
      expect(Array.isArray(result)).toBe(true);
    }
  });

  it("returns [] when Temporal.ZonedDateTime.from throws", () => {
    mockTemporalZonedDateTimeFromThrow();
    expect(
      mergeIntervalsZoned([
        {
          start: "2024-01-01T00:00:00+00:00[UTC]",
          end: "2024-01-10T00:00:00+00:00[UTC]",
        },
      ]),
    ).toEqual([]);
  });

  it.each(
    battleTestTimeZones.map((timeZone) => {
      const aStartInstant = Temporal.Instant.from("2024-01-01T00:00:00Z");
      const aEndInstant = Temporal.Instant.from("2024-01-10T00:00:00Z");
      const bStartInstant = Temporal.Instant.from("2024-01-05T00:00:00Z");
      const bEndInstant = Temporal.Instant.from("2024-01-15T00:00:00Z");

      return {
        timeZone,
        aStart: aStartInstant.toZonedDateTimeISO(timeZone).toString(),
        aEnd: aEndInstant.toZonedDateTimeISO(timeZone).toString(),
        bStart: bStartInstant.toZonedDateTimeISO(timeZone).toString(),
        bEnd: bEndInstant.toZonedDateTimeISO(timeZone).toString(),
        expectedStart: aStartInstant.toString(),
        expectedEnd: bEndInstant.toString(),
      };
    }),
  )(
    "merges overlapping intervals by instant in $timeZone",
    ({ aStart, aEnd, bStart, bEnd, expectedStart, expectedEnd }) => {
      const result = mergeIntervalsZoned([
        { start: aStart, end: aEnd },
        { start: bStart, end: bEnd },
      ]);

      expect(result).toHaveLength(1);
      expect(
        Temporal.ZonedDateTime.from(result[0].start).toInstant().toString(),
      ).toBe(expectedStart);
      expect(
        Temporal.ZonedDateTime.from(result[0].end).toInstant().toString(),
      ).toBe(expectedEnd);
    },
  );

  // 2024-03-10: America/Chicago spring-forward, 02:00 local skips to 03:00 local
  // (transition instant is 2024-03-10T08:00:00Z). Verified against real Temporal.
  it("keeps intervals separate when local clocks look adjacent across a DST spring-forward gap but the instants are 1 hour apart", () => {
    expect(
      mergeIntervalsZoned([
        {
          start: "2024-03-10T00:00:00-06:00[America/Chicago]",
          end: "2024-03-10T01:00:00-06:00[America/Chicago]",
        },
        {
          start: "2024-03-10T03:00:00-05:00[America/Chicago]",
          end: "2024-03-10T04:00:00-05:00[America/Chicago]",
        },
      ]),
    ).toEqual([
      {
        start: "2024-03-10T00:00:00-06:00[America/Chicago]",
        end: "2024-03-10T01:00:00-06:00[America/Chicago]",
      },
      {
        start: "2024-03-10T03:00:00-05:00[America/Chicago]",
        end: "2024-03-10T04:00:00-05:00[America/Chicago]",
      },
    ]);
  });

  it("merges intervals that are adjacent exactly at the DST spring-forward transition instant, across zones", () => {
    expect(
      mergeIntervalsZoned([
        {
          start: "2024-03-10T06:00:00+00:00[UTC]",
          end: "2024-03-10T08:00:00+00:00[UTC]",
        },
        {
          start: "2024-03-10T03:00:00-05:00[America/Chicago]",
          end: "2024-03-10T05:00:00-05:00[America/Chicago]",
        },
      ]),
    ).toEqual([
      {
        start: "2024-03-10T06:00:00+00:00[UTC]",
        end: "2024-03-10T05:00:00-05:00[America/Chicago]",
      },
    ]);
  });
  // The arguments name different calendars (hebrew and a bare iso8601 string), so the
  // result is the sentinel (there is no single output calendar).
  it("returns [] when the interval endpoints name different calendars", () => {
    expect(
      mergeIntervalsZoned([
        {
          start: "2024-01-01T00:00:00+00:00[UTC][u-ca=hebrew]",
          end: "2024-06-30T23:59:59+00:00[UTC]",
        },
      ]),
    ).toEqual([]);
  });
});

// Expected values: instants fixed by the offsets; the strings keep the calendar annotation. The
// four chinese or dangi month rows come from native Temporal (V8, ICU4X), Node v26.12.1 with
// --harmony-temporal.
describe("mergeIntervalsZoned in the chinese and dangi calendars", () => {
  it("merges overlapping chinese intervals", () => {
    expect(
      mergeIntervalsZoned([
        {
          start: "1917-03-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
          end: "1917-07-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        },
        {
          start: "1917-05-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
          end: "1917-09-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        },
      ]),
    ).toEqual([
      {
        start: "1917-03-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        end: "1917-09-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
      },
    ]);
  });

  it("merges overlapping dangi intervals", () => {
    expect(
      mergeIntervalsZoned([
        {
          start: "2017-03-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
          end: "2017-07-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        },
        {
          start: "2017-05-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
          end: "2017-09-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        },
      ]),
    ).toEqual([
      {
        start: "2017-03-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        end: "2017-09-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
      },
    ]);
  });
});
