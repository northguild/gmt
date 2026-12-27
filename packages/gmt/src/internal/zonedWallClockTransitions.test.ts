import { isNativePass } from "../test/nativePass";
import { Temporal } from "./temporal";
import {
  nextTransitionAfter,
  TRANSITION_STEP_NANOSECONDS,
} from "./zonedWallClock";
import {
  zonedNextTransition,
  zonedPreviousTransition,
} from "./zonedWallClockOperations";

const epochOf = (instant: string): bigint =>
  Temporal.Instant.from(instant).epochNanoseconds;

const at = (instant: string, timeZone: string): Temporal.ZonedDateTime =>
  Temporal.Instant.from(instant).toZonedDateTimeISO(timeZone);

const instantOf = (zoned: Temporal.ZonedDateTime | null): string | null =>
  zoned === null ? null : zoned.toInstant().toString();

/**
 * Expected values: Node 26.10.0's native Temporal and `zdump -v` (tz 2026c), TC39
 * `GetNamedTimeZoneNextTransition` / `GetNamedTimeZonePreviousTransition`. Every row is settled
 * history, the same in tz 2025c.
 */
describe("zonedNextTransition", () => {
  // America/Boa_Vista: -04→-03 2000-10-08T04:00Z, -03→-04 2000-10-15T03:00Z (601,200 s apart,
  // the closest pair in the tz database), and no change since.
  it.each`
    from                                | expected
    ${"2000-07-01T00:00:00Z"}           | ${"2000-10-08T04:00:00Z"}
    ${"2000-07-02T00:00:00Z"}           | ${"2000-10-08T04:00:00Z"}
    ${"2000-10-01T12:00:00Z"}           | ${"2000-10-08T04:00:00Z"}
    ${"2000-10-07T00:00:00Z"}           | ${"2000-10-08T04:00:00Z"}
    ${"2000-10-08T03:59:59Z"}           | ${"2000-10-08T04:00:00Z"}
    ${"2000-10-08T03:59:59.999999999Z"} | ${"2000-10-08T04:00:00Z"}
    ${"2000-10-08T04:00:00Z"}           | ${"2000-10-15T03:00:00Z"}
    ${"2000-10-15T02:59:59.999999999Z"} | ${"2000-10-15T03:00:00Z"}
    ${"2000-10-15T03:00:00Z"}           | ${null}
  `(
    "finds $expected after $from in America/Boa_Vista",
    ({ from, expected }) => {
      expect(
        instantOf(zonedNextTransition(at(from, "America/Boa_Vista"))),
      ).toBe(expected);
    },
  );

  // Three offsets inside 14 days.
  it.each`
    timeZone               | from                      | expected
    ${"Europe/Riga"}       | ${"1944-04-15T12:00:00Z"} | ${"1944-10-02T01:00:00Z"}
    ${"Europe/Riga"}       | ${"1944-09-25T00:00:00Z"} | ${"1944-10-02T01:00:00Z"}
    ${"Europe/Riga"}       | ${"1944-10-02T01:00:00Z"} | ${"1944-10-12T23:00:00Z"}
    ${"Europe/Simferopol"} | ${"1943-10-15T12:00:00Z"} | ${"1944-04-03T01:00:00Z"}
    ${"Europe/Simferopol"} | ${"1944-04-03T01:00:00Z"} | ${"1944-04-12T22:00:00Z"}
    ${"Africa/El_Aaiun"}   | ${"1976-03-28T00:30:00Z"} | ${"1976-04-14T01:00:00Z"}
    ${"Africa/El_Aaiun"}   | ${"1976-04-14T00:30:00Z"} | ${"1976-04-14T01:00:00Z"}
    ${"Africa/El_Aaiun"}   | ${"1976-04-14T01:00:00Z"} | ${"1976-05-01T00:00:00Z"}
  `(
    "finds $expected after $from in $timeZone",
    ({ timeZone, from, expected }) => {
      expect(instantOf(zonedNextTransition(at(from, timeZone)))).toBe(expected);
    },
  );

  it.each`
    timeZone              | from                      | expected
    ${"Asia/Tokyo"}       | ${"1960-01-01T00:00:00Z"} | ${null}
    ${"America/New_York"} | ${"3000-01-01T00:00:00Z"} | ${"3000-03-09T07:00:00Z"}
    ${"UTC"}              | ${"2000-01-01T00:00:00Z"} | ${null}
    ${"+05:00"}           | ${"2000-01-01T00:00:00Z"} | ${null}
  `(
    "finds $expected after $from in $timeZone",
    ({ timeZone, from, expected }) => {
      expect(instantOf(zonedNextTransition(at(from, timeZone)))).toBe(expected);
    },
  );

  it.each`
    until                               | expected
    ${"2000-10-08T04:00:00Z"}           | ${"2000-10-08T04:00:00Z"}
    ${"2000-10-08T03:59:59.999999999Z"} | ${null}
    ${"2000-10-02T00:00:00Z"}           | ${null}
    ${"2001-10-01T00:00:00Z"}           | ${"2000-10-08T04:00:00Z"}
  `(
    "finds $expected after 2000-10-01T12:00:00Z in America/Boa_Vista when the search ends at $until",
    ({ until, expected }) => {
      expect(
        instantOf(
          zonedNextTransition(
            at("2000-10-01T12:00:00Z", "America/Boa_Vista"),
            epochOf(until),
          ),
        ),
      ).toBe(expected);
    },
  );
});

// Asia/Tokyo's last change is 1951-09-08T15:00:00Z, so a limit far past it finds nothing.
// America/New_York's rules repeat, so a limit at the very change (3000-03-09T07:00:00Z) still finds
// it, and one nanosecond less does not.
describe("a limited search and the no-further-change horizon", () => {
  it.each`
    timeZone              | from                      | until                               | expected
    ${"Asia/Tokyo"}       | ${"2000-01-01T00:00:00Z"} | ${"6000-01-01T00:00:00Z"}           | ${null}
    ${"Asia/Tokyo"}       | ${"2000-01-01T00:00:00Z"} | ${"+275760-09-13T00:00:00Z"}        | ${null}
    ${"America/Phoenix"}  | ${"1970-01-01T00:00:00Z"} | ${"5000-01-01T00:00:00Z"}           | ${null}
    ${"America/New_York"} | ${"3000-01-01T00:00:00Z"} | ${"3000-03-09T07:00:00Z"}           | ${"3000-03-09T07:00:00Z"}
    ${"America/New_York"} | ${"3000-01-01T00:00:00Z"} | ${"3000-03-09T06:59:59.999999999Z"} | ${null}
    ${"America/New_York"} | ${"3000-01-01T00:00:00Z"} | ${"6000-01-01T00:00:00Z"}           | ${"3000-03-09T07:00:00Z"}
  `(
    "finds $expected after $from in $timeZone when the search ends at $until",
    ({ timeZone, from, until, expected }) => {
      expect(
        instantOf(zonedNextTransition(at(from, timeZone), epochOf(until))),
      ).toBe(expected);
    },
  );

  it.each`
    timeZone              | from                         | since                        | expected
    ${"Asia/Tokyo"}       | ${"6000-01-01T00:00:00Z"}    | ${"2000-01-01T00:00:00Z"}    | ${null}
    ${"Asia/Tokyo"}       | ${"6000-01-01T00:00:00Z"}    | ${"1900-01-01T00:00:00Z"}    | ${"1951-09-08T15:00:00Z"}
    ${"Asia/Tokyo"}       | ${"6000-01-01T00:00:00Z"}    | ${"1951-09-08T15:00:00Z"}    | ${null}
    ${"Asia/Tokyo"}       | ${"+275760-09-13T00:00:00Z"} | ${"-271821-04-20T00:00:00Z"} | ${"1951-09-08T15:00:00Z"}
    ${"America/New_York"} | ${"3000-06-01T00:00:00Z"}    | ${"2000-01-01T00:00:00Z"}    | ${"3000-03-09T07:00:00Z"}
    ${"America/New_York"} | ${"3000-06-01T00:00:00Z"}    | ${"3000-03-09T07:00:00Z"}    | ${null}
  `(
    "finds $expected before $from in $timeZone when the search stops after $since",
    ({ timeZone, from, since, expected }) => {
      expect(
        instantOf(zonedPreviousTransition(at(from, timeZone), epochOf(since))),
      ).toBe(expected);
    },
  );
});

describe("nextTransitionAfter", () => {
  it.each`
    timeZone               | from                         | until                        | expected
    ${"America/Boa_Vista"} | ${"2000-10-01T00:00:00Z"}    | ${"2001-01-01T00:00:00Z"}    | ${"2000-10-08T04:00:00Z"}
    ${"America/Boa_Vista"} | ${"2000-10-08T04:00:00Z"}    | ${"2000-10-15T03:00:00Z"}    | ${"2000-10-15T03:00:00Z"}
    ${"America/Boa_Vista"} | ${"2000-10-08T04:00:00Z"}    | ${"2000-10-15T02:59:59Z"}    | ${null}
    ${"America/Boa_Vista"} | ${"2000-10-01T00:00:00Z"}    | ${"2000-10-01T00:00:00Z"}    | ${null}
    ${"America/Boa_Vista"} | ${"2000-10-01T00:00:00Z"}    | ${"2000-09-01T00:00:00Z"}    | ${null}
    ${"Europe/London"}     | ${"2024-01-01T00:00:00Z"}    | ${"2025-01-01T00:00:00Z"}    | ${"2024-03-31T01:00:00Z"}
    ${"Europe/London"}     | ${"2024-03-31T01:00:00Z"}    | ${"2034-01-01T00:00:00Z"}    | ${"2024-10-27T01:00:00Z"}
    ${"Europe/Riga"}       | ${"1944-10-02T01:00:00Z"}    | ${"1945-01-01T00:00:00Z"}    | ${"1944-10-12T23:00:00Z"}
    ${"Africa/El_Aaiun"}   | ${"1976-04-14T01:00:00Z"}    | ${"1977-01-01T00:00:00Z"}    | ${"1976-05-01T00:00:00Z"}
    ${"America/New_York"}  | ${"3000-01-01T00:00:00Z"}    | ${"3001-01-01T00:00:00Z"}    | ${"3000-03-09T07:00:00Z"}
    ${"America/New_York"}  | ${"+275760-09-13T00:00:00Z"} | ${"+275760-09-13T00:00:00Z"} | ${null}
  `(
    "finds $expected after $from in $timeZone up to $until",
    ({ timeZone, from, until, expected }) => {
      expect(nextTransitionAfter(timeZone, epochOf(from), epochOf(until))).toBe(
        expected === null ? null : epochOf(expected),
      );
    },
  );
});

describe("zonedPreviousTransition", () => {
  it.each`
    timeZone               | from                         | expected
    ${"America/Boa_Vista"} | ${"2001-06-01T00:00:00Z"}    | ${"2000-10-15T03:00:00Z"}
    ${"America/Boa_Vista"} | ${"2000-10-20T12:00:00Z"}    | ${"2000-10-15T03:00:00Z"}
    ${"America/Boa_Vista"} | ${"2000-10-15T03:00:00Z"}    | ${"2000-10-08T04:00:00Z"}
    ${"America/Boa_Vista"} | ${"2000-10-08T04:00:00Z"}    | ${"2000-02-27T03:00:00Z"}
    ${"Europe/Riga"}       | ${"1944-10-20T12:00:00Z"}    | ${"1944-10-12T23:00:00Z"}
    ${"Europe/Riga"}       | ${"1944-10-12T23:00:00Z"}    | ${"1944-10-02T01:00:00Z"}
    ${"Europe/Simferopol"} | ${"1944-04-20T12:00:00Z"}    | ${"1944-04-12T22:00:00Z"}
    ${"Europe/Simferopol"} | ${"1944-04-12T22:00:00Z"}    | ${"1944-04-03T01:00:00Z"}
    ${"Asia/Tokyo"}        | ${"2024-01-01T00:00:00Z"}    | ${"1951-09-08T15:00:00Z"}
    ${"Asia/Tokyo"}        | ${"3000-01-01T00:00:00Z"}    | ${"1951-09-08T15:00:00Z"}
    ${"America/New_York"}  | ${"+275760-09-13T00:00:00Z"} | ${"+275760-03-09T07:00:00Z"}
    ${"UTC"}               | ${"2000-01-01T00:00:00Z"}    | ${null}
  `(
    "finds $expected before $from in $timeZone",
    ({ timeZone, from, expected }) => {
      expect(instantOf(zonedPreviousTransition(at(from, timeZone)))).toBe(
        expected,
      );
    },
  );

  it.each`
    since                               | expected
    ${"2000-10-01T00:00:00Z"}           | ${"2000-10-15T03:00:00Z"}
    ${"2000-10-15T02:59:59.999999999Z"} | ${"2000-10-15T03:00:00Z"}
    ${"2000-10-15T03:00:00Z"}           | ${null}
    ${"2000-10-18T00:00:00Z"}           | ${null}
  `(
    "finds $expected before 2000-10-20T12:00:00Z in America/Boa_Vista when the search stops after $since",
    ({ since, expected }) => {
      expect(
        instantOf(
          zonedPreviousTransition(
            at("2000-10-20T12:00:00Z", "America/Boa_Vista"),
            epochOf(since),
          ),
        ),
      ).toBe(expected);
    },
  );
});

// The two directions at the ends of a search: a change exactly on the start is never the answer, and
// a limit at or behind the start, or past the last instant, is answered and not thrown.
describe("a limited search at its ends", () => {
  it.each`
    from                         | until                        | expected
    ${"2000-10-08T04:00:00Z"}    | ${"2000-10-14T00:00:00Z"}    | ${null}
    ${"2000-10-08T04:00:00Z"}    | ${"2000-10-08T04:00:00Z"}    | ${null}
    ${"2000-10-08T04:00:00Z"}    | ${"2000-10-01T00:00:00Z"}    | ${null}
    ${"2000-10-08T03:59:59Z"}    | ${"2000-10-20T00:00:00Z"}    | ${"2000-10-08T04:00:00Z"}
    ${"+275760-09-13T00:00:00Z"} | ${"+275760-09-13T00:00:00Z"} | ${null}
  `(
    "finds $expected after $from in America/Boa_Vista up to $until",
    ({ from, until, expected }) => {
      expect(
        instantOf(
          zonedNextTransition(at(from, "America/Boa_Vista"), epochOf(until)),
        ),
      ).toBe(expected);
    },
  );

  it.each`
    from                         | since                        | expected
    ${"2000-10-15T03:00:00Z"}    | ${"2000-10-09T00:00:00Z"}    | ${null}
    ${"2000-10-15T03:00:00Z"}    | ${"2000-10-15T03:00:00Z"}    | ${null}
    ${"2000-10-15T03:00:00Z"}    | ${"2000-10-20T00:00:00Z"}    | ${null}
    ${"2000-10-15T03:00:01Z"}    | ${"2000-10-01T00:00:00Z"}    | ${"2000-10-15T03:00:00Z"}
    ${"-271821-04-20T00:00:00Z"} | ${"-271821-04-20T00:00:00Z"} | ${null}
  `(
    "finds $expected before $from in America/Boa_Vista back to $since",
    ({ from, since, expected }) => {
      expect(
        instantOf(
          zonedPreviousTransition(
            at(from, "America/Boa_Vista"),
            epochOf(since),
          ),
        ),
      ).toBe(expected);
    },
  );

  // A daylight check near either end of the range passes a limit outside it.
  it("takes a limit outside the representable range", () => {
    const last = at("+275760-09-12T00:00:00Z", "America/Santiago");
    const first = at("-271821-04-21T00:00:00Z", "America/Santiago");
    const year = 365n * 86_400_000_000_000n;

    expect(zonedNextTransition(last, last.epochNanoseconds + year)).toBeNull();
    expect(
      zonedPreviousTransition(first, first.epochNanoseconds - year),
    ).toBeNull();
  });
});

/** The closest pair of changes in the tz database: America/Boa_Vista's in October 2000. */
const CLOSEST_PAIR = 601_200_000_000_000n;

/**
 * The assumption behind the step of a limited search. Two changes that undo each other inside one
 * step would leave the offset the same at both its ends, and the search would pass them by.
 */
describe("the closest pair of offset changes in the tz database", () => {
  it("is over a day more than the step of a limited search", () => {
    expect(
      TRANSITION_STEP_NANOSECONDS + 86_400_000_000_000n,
    ).toBeLessThanOrEqual(CLOSEST_PAIR);
  });

  // The weekly native-suite run is the guard against a tz release that adds a closer pair, and the
  // only run with this test. The polyfill compares the offsets at the ends of fixed periods, 19 days
  // in most zones and never under 6, so it cannot see a closer pair and would pass here regardless.
  // The sweep covers every zone the runtime knows, because a release can add a pair to any of them,
  // and Morocco's changes are listed to 2087.
  if (isNativePass) {
    it("is America/Boa_Vista's in 2000, 601,200 s apart, in the engine's own data", () => {
      const end = epochOf("2100-01-01T00:00:00Z");
      let closest: bigint | null = null;

      for (const timeZone of Intl.supportedValuesOf("timeZone")) {
        let change = at("1840-01-01T00:00:00Z", timeZone).getTimeZoneTransition(
          "next",
        );
        for (
          let next = change?.getTimeZoneTransition("next") ?? null;
          change !== null && next !== null && next.epochNanoseconds < end;
          change = next, next = next.getTimeZoneTransition("next")
        ) {
          const gap = next.epochNanoseconds - change.epochNanoseconds;
          if (closest === null || gap < closest) closest = gap;
        }
      }

      // A tz release that changes the closest pair needs a conscious edit here and to the step.
      expect(closest).toBe(CLOSEST_PAIR);
    });
  }
});
