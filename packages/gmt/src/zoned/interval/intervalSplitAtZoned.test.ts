import { Temporal } from "../../internal/temporal";
import { mockTemporalZonedDateTimeFromThrow } from "../../test/mocks";
import { battleTestTimeZones } from "../../test/timeZoneMatrix";
import { intervalSplitAtZoned } from "./intervalSplitAtZoned";

describe("intervalSplitAtZoned", () => {
  // Half-open, coding-standards § 8 (A = 2024-01-01T09:00Z, B = 12:00Z, D = 17:00Z): the same output as before,
  // now read as half-open pieces that partition [A, D) — B belongs only to [B, D).
  it("splits [A, D) at B into [A, B) and [B, D)", () => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T09:00:00+00:00[UTC]",
        "2024-01-01T17:00:00+00:00[UTC]",
        ["2024-01-01T12:00:00+00:00[UTC]"],
      ),
    ).toEqual([
      {
        start: "2024-01-01T09:00:00+00:00[UTC]",
        end: "2024-01-01T12:00:00+00:00[UTC]",
      },
      {
        start: "2024-01-01T12:00:00+00:00[UTC]",
        end: "2024-01-01T17:00:00+00:00[UTC]",
      },
    ]);
  });

  it("splits at a single in-range point", () => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "2024-01-10T00:00:00+00:00[UTC]",
        ["2024-01-05T00:00:00+00:00[UTC]"],
      ),
    ).toEqual([
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-05T00:00:00+00:00[UTC]",
      },
      {
        start: "2024-01-05T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00+00:00[UTC]",
      },
    ]);
  });

  it("sorts unsorted points (by instant) before splitting into 3+ segments", () => {
    const result = intervalSplitAtZoned(
      "2024-01-01T00:00:00+00:00[UTC]",
      "2024-01-10T00:00:00+00:00[UTC]",
      ["2024-01-07T00:00:00+00:00[UTC]", "2024-01-03T00:00:00+00:00[UTC]"],
    );
    expect(result).toEqual([
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-03T00:00:00+00:00[UTC]",
      },
      {
        start: "2024-01-03T00:00:00+00:00[UTC]",
        end: "2024-01-07T00:00:00+00:00[UTC]",
      },
      {
        start: "2024-01-07T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00+00:00[UTC]",
      },
    ]);
  });

  it("drops points outside the interval", () => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "2024-01-10T00:00:00+00:00[UTC]",
        ["2024-06-01T00:00:00+00:00[UTC]"],
      ),
    ).toEqual([
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00+00:00[UTC]",
      },
    ]);
  });

  it("drops points exactly on the boundaries (same instant as start/end)", () => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "2024-01-10T00:00:00+00:00[UTC]",
        ["2024-01-01T00:00:00+00:00[UTC]", "2024-01-10T00:00:00+00:00[UTC]"],
      ),
    ).toEqual([
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00+00:00[UTC]",
      },
    ]);
  });

  it("collapses duplicate-instant points (same wall clock) to a single boundary", () => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "2024-01-10T00:00:00+00:00[UTC]",
        ["2024-01-05T00:00:00+00:00[UTC]", "2024-01-05T00:00:00+00:00[UTC]"],
      ),
    ).toEqual([
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-05T00:00:00+00:00[UTC]",
      },
      {
        start: "2024-01-05T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00+00:00[UTC]",
      },
    ]);
  });

  it("collapses duplicate points expressed via different time zones (same instant)", () => {
    const result = intervalSplitAtZoned(
      "2024-01-01T00:00:00+00:00[UTC]",
      "2024-01-10T00:00:00+00:00[UTC]",
      [
        "2024-01-05T00:00:00+00:00[UTC]",
        "2024-01-05T00:00:00-05:00[America/New_York]", // 2024-01-05T05:00:00Z, a different instant
      ],
    );
    expect(result).toHaveLength(3);
  });

  it("splits using instant comparison even when the point carries a different time zone", () => {
    const result = intervalSplitAtZoned(
      "2024-01-01T00:00:00+00:00[UTC]",
      "2024-01-10T00:00:00+00:00[UTC]",
      ["2024-01-05T00:00:00-05:00[America/New_York]"],
    );
    expect(result).toHaveLength(2);
    expect(
      Temporal.ZonedDateTime.from(result[0].end).toInstant().toString(),
    ).toBe("2024-01-05T05:00:00Z");
  });

  it("returns the whole interval unsplit for an empty points array", () => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "2024-01-10T00:00:00+00:00[UTC]",
        [],
      ),
    ).toEqual([
      {
        start: "2024-01-01T00:00:00+00:00[UTC]",
        end: "2024-01-10T00:00:00+00:00[UTC]",
      },
    ]);
  });

  it.each`
    start                               | end
    ${"invalid"}                        | ${"2024-01-10T00:00:00+00:00[UTC]"}
    ${"2024-01-10T00:00:00+00:00[UTC]"} | ${"2024-01-01T00:00:00+00:00[UTC]"}
    ${"2024-12-31T23:59:60+00:00[UTC]"} | ${"2024-01-10T00:00:00+00:00[UTC]"}
  `("returns [] for invalid $start, $end", ({ start, end }) => {
    expect(
      intervalSplitAtZoned(start, end, ["2024-01-05T00:00:00+00:00[UTC]"]),
    ).toEqual([]);
  });

  it.each`
    points
    ${"not-an-array"}
    ${["not-a-zoneddatetime"]}
    ${["2024-01-05T00:00:00Z"]}
    ${["2024-06-30T23:59:60+00:00[UTC]"]}
    ${[123]}
    ${[null]}
  `("returns [] for invalid points $points", ({ points }) => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "2024-01-10T00:00:00+00:00[UTC]",
        points,
      ),
    ).toEqual([]);
  });

  it("proves zone-invariance across battleTestTimeZones for split point", () => {
    const startInstant = Temporal.Instant.from("2024-01-01T00:00:00Z");
    const endInstant = Temporal.Instant.from("2024-06-30T23:59:59Z");
    const pointInstant = Temporal.Instant.from("2024-03-15T00:00:00Z");

    for (const timeZone of battleTestTimeZones) {
      const start = startInstant.toZonedDateTimeISO(timeZone).toString();
      const end = endInstant.toZonedDateTimeISO(timeZone).toString();
      const point = pointInstant.toZonedDateTimeISO(timeZone).toString();

      const result = intervalSplitAtZoned(start, end, [point]);
      expect(result).toHaveLength(2);
      expect(
        Temporal.ZonedDateTime.from(result[0].end).toInstant().toString(),
      ).toBe(pointInstant.toString());
    }
  });

  it("returns [] when Temporal.ZonedDateTime.from throws", () => {
    mockTemporalZonedDateTimeFromThrow();
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "2024-01-10T00:00:00+00:00[UTC]",
        ["2024-01-05T00:00:00+00:00[UTC]"],
      ),
    ).toEqual([]);
  });

  it("proves zone-invariance across battleTestTimeZones", () => {
    const startInstant = Temporal.Instant.from("2024-01-01T00:00:00Z");
    const endInstant = Temporal.Instant.from("2024-01-10T00:00:00Z");
    const pointInstant = Temporal.Instant.from("2024-01-05T00:00:00Z");

    for (const timeZone of battleTestTimeZones) {
      const start = startInstant.toZonedDateTimeISO(timeZone).toString();
      const end = endInstant.toZonedDateTimeISO(timeZone).toString();
      const point = pointInstant.toZonedDateTimeISO(timeZone).toString();

      const result = intervalSplitAtZoned(start, end, [point]);
      expect(result).toHaveLength(2);
      expect(
        Temporal.ZonedDateTime.from(result[0].end).toInstant().toString(),
      ).toBe(pointInstant.toString());
    }
  });

  it("splits at a wall-clock time that falls in the America/Chicago spring-forward gap", () => {
    // Verified against real Temporal: wall clock 2024-03-10T02:30:00 does not exist in
    // America/Chicago (clocks jump 02:00 -> 03:00); Temporal.ZonedDateTime.from resolves it
    // forward (compatible disambiguation) to 2024-03-10T03:30:00-05:00[America/Chicago].
    const start = "2024-03-10T00:00:00-06:00[America/Chicago]";
    const end = "2024-03-10T06:00:00-05:00[America/Chicago]";
    const gapPoint = "2024-03-10T02:30:00[America/Chicago]";

    const result = intervalSplitAtZoned(start, end, [gapPoint]);

    expect(result).toEqual([
      { start, end: "2024-03-10T03:30:00-05:00[America/Chicago]" },
      { start: "2024-03-10T03:30:00-05:00[America/Chicago]", end },
    ]);
  });

  it("treats America/Chicago fall-back points with the same wall clock but different offsets as distinct instants", () => {
    // Verified against real Temporal: 2024-11-03T01:30:00 occurs twice in America/Chicago
    // (clocks fall back 02:00 -> 01:00). The -05:00 occurrence (before the fold) is
    // 2024-11-03T06:30:00Z; the -06:00 occurrence (after the fold) is 2024-11-03T07:30:00Z.
    const start = "2024-11-03T00:00:00-05:00[America/Chicago]";
    const end = "2024-11-03T04:00:00-06:00[America/Chicago]";
    const earlierFold = "2024-11-03T01:30:00-05:00[America/Chicago]";
    const laterFold = "2024-11-03T01:30:00-06:00[America/Chicago]";

    const result = intervalSplitAtZoned(start, end, [laterFold, earlierFold]);

    expect(result).toEqual([
      { start, end: earlierFold },
      { start: earlierFold, end: laterFold },
      { start: laterFold, end },
    ]);
  });
  // The arguments name different calendars (hebrew and a bare iso8601 string), so the
  // result is the sentinel (there is no single output calendar).
  it("returns [] when start and end name different calendars", () => {
    expect(
      intervalSplitAtZoned(
        "2024-01-01T00:00:00+00:00[UTC][u-ca=hebrew]",
        "2024-06-30T23:59:59+00:00[UTC]",
        [],
      ),
    ).toEqual([]);
  });
});

// A point on `start` or `end` is dropped, and no point lies strictly inside a zero-length
// interval, so the whole interval comes back unsplit: one piece whose `end` equals its `start`.
// This is the only way a piece can be empty.
describe("intervalSplitAtZoned on a zero-length interval", () => {
  it.each`
    points                                | why
    ${[]}                                 | ${"no points"}
    ${["2024-01-05T12:00:00+00:00[UTC]"]} | ${"a point on the interval's only value"}
  `(
    "returns the one empty piece for start = end = 2024-01-05T12:00:00+00:00[UTC] with points $points ($why)",
    ({ points }) => {
      expect(
        intervalSplitAtZoned(
          "2024-01-05T12:00:00+00:00[UTC]",
          "2024-01-05T12:00:00+00:00[UTC]",
          points,
        ),
      ).toEqual([
        {
          start: "2024-01-05T12:00:00+00:00[UTC]",
          end: "2024-01-05T12:00:00+00:00[UTC]",
        },
      ]);
    },
  );
});

describe("intervalSplitAtZoned point order", () => {
  const start = "2024-01-01T00:00:00+00:00[UTC]";
  const end = "2024-01-10T00:00:00+00:00[UTC]";
  const inUtc = "2024-01-05T05:00:00+00:00[UTC]";
  const inNewYork = "2024-01-05T00:00:00-05:00[America/New_York]";

  // Both name the instant 2024-01-05T05:00Z; the sort is stable, so the first in input order is
  // the boundary.
  it.each`
    points                | boundary
    ${[inUtc, inNewYork]} | ${inUtc}
    ${[inNewYork, inUtc]} | ${inNewYork}
  `("keeps $boundary for points $points", ({ points, boundary }) => {
    expect(intervalSplitAtZoned(start, end, points)).toEqual([
      { start, end: boundary },
      { start: boundary, end },
    ]);
  });

  // Equal instants that are not adjacent in the input still sort together and collapse to the
  // first of them in input order; a point one nanosecond later stays a boundary of its own.
  it("keeps the first of three equal instants separated in the input by other points", () => {
    const later = "2024-01-08T00:00:00+00:00[UTC]";
    const oneNanosecondLater = "2024-01-05T05:00:00.000000001+00:00[UTC]";

    expect(
      intervalSplitAtZoned(start, end, [
        inNewYork,
        later,
        oneNanosecondLater,
        inUtc,
        "2024-01-05T06:00:00+01:00[Europe/Paris]",
      ]),
    ).toEqual([
      { start, end: inNewYork },
      { start: inNewYork, end: oneNanosecondLater },
      { start: oneNanosecondLater, end: later },
      { start: later, end },
    ]);
  });

  it("sorts 1000 points without building an Instant per comparison", () => {
    const points = Array.from({ length: 1000 }, (_, index) =>
      new Temporal.ZonedDateTime(
        BigInt(1704067200 + (1000 - index) * 600) * 1_000_000_000n,
        "UTC",
      ).toString(),
    );
    const toInstant = vi.spyOn(Temporal.ZonedDateTime.prototype, "toInstant");

    try {
      const result = intervalSplitAtZoned(start, end, points);

      expect(result).toHaveLength(1001);
      // The two calls are the interval's own validation, not one per point or comparison.
      expect(toInstant).toHaveBeenCalledTimes(2);
    } finally {
      toInstant.mockRestore();
    }
  });
});

// Expected values: instants fixed by the offsets; the strings keep the calendar annotation. The
// four chinese or dangi month rows come from native Temporal (V8, ICU4X), Node v26.12.1 with
// --harmony-temporal.
describe("intervalSplitAtZoned in the chinese and dangi calendars", () => {
  it("splits a chinese interval at a point", () => {
    expect(
      intervalSplitAtZoned(
        "1917-03-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        "1917-07-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        ["1917-05-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]"],
      ),
    ).toEqual([
      {
        start: "1917-03-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        end: "1917-05-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
      },
      {
        start: "1917-05-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        end: "1917-07-01T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
      },
    ]);
  });

  it("splits a dangi interval at a point", () => {
    expect(
      intervalSplitAtZoned(
        "2017-03-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        "2017-07-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        ["2017-05-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]"],
      ),
    ).toEqual([
      {
        start: "2017-03-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        end: "2017-05-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
      },
      {
        start: "2017-05-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        end: "2017-07-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
      },
    ]);
  });
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("intervalSplitAtZoned with a hole in the list", () => {
  it.each`
    list                                                                                                         | label
    ${Object.assign(new Array(3), { 0: "2026-02-01T00:00:00+00:00[UTC]", 2: "2026-03-01T00:00:00+00:00[UTC]" })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: "2026-02-01T00:00:00+00:00[UTC]" })}                                      | ${"a hole first"}
    ${new Array(1)}                                                                                              | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                                                                    | ${"2**32 - 1 holes, without walking them"}
  `("returns [] for '$label'", ({ list }) => {
    expect(
      intervalSplitAtZoned(
        "2026-01-01T00:00:00+00:00[UTC]",
        "2026-04-01T00:00:00+00:00[UTC]",
        list,
      ),
    ).toEqual([]);
  });
});
