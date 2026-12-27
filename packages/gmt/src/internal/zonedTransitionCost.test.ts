import { getDstTransitions } from "../zoned/get/getDstTransitions";
import { isNativePass } from "../test/nativePass";
import { createLocalResolver } from "./localResolution";
import { Temporal } from "./temporal";
import {
  zonedNextTransition,
  zonedPreviousTransition,
} from "./zonedWallClockOperations";

/*
 * What a transition search costs, counted in `Intl.DateTimeFormat` reads. A caller that gives a
 * limit never uses what lies past it, so the search must not go there. Temporal alone reads on to
 * three years past today, or back to 1843: about 4,300 reads for America/Boa_Vista from 1843.
 *
 * The polyfill remembers each offset it has read for the life of the worker, so a zone another test
 * has searched costs nothing. Stubbing a variable gives this file a worker of its own (see
 * `isolationGroups.ts`), and every row has a zone no other row uses.
 *
 * The bounds: the polyfill reads the offset at the ends of 6-day periods in the zones below, at
 * most 62 in a year, and pins a change to the second in about 20 more reads.
 */
vi.stubEnv("GMT_TEST_OWN_WORKER", "1");

/** A search that reads nothing counts nothing. A native Temporal reads no formatter at all. */
const LEAST_READS = isNativePass ? 0 : 1;

const DAY = 86_400_000_000_000n;

const at = (instant: string, timeZone: string): Temporal.ZonedDateTime =>
  Temporal.Instant.from(instant).toZonedDateTimeISO(timeZone);

/** The answer of `search`, and how many times it read a formatter. */
function counted<T>(search: () => T): { answer: T; reads: number } {
  const parts = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
  const answer = search();
  return { answer, reads: parts.mock.calls.length };
}

describe("a limited search reads no further than its limit", () => {
  it("forward for a year, before the zone's first change (America/Boa_Vista, 1846)", () => {
    const start = at("1846-02-01T00:00:00Z", "America/Boa_Vista");
    const { answer, reads } = counted(() =>
      zonedNextTransition(start, start.epochNanoseconds + 366n * DAY),
    );

    expect(answer).toBeNull();
    expect(reads).toBeGreaterThanOrEqual(LEAST_READS);
    expect(reads).toBeLessThanOrEqual(100);
  });

  it("back for a year, before the zone's first change (America/Maceio, 1912)", () => {
    const start = at("1912-06-01T00:00:00Z", "America/Maceio");
    const { answer, reads } = counted(() =>
      zonedPreviousTransition(start, start.epochNanoseconds - 366n * DAY),
    );

    expect(answer).toBeNull();
    expect(reads).toBeGreaterThanOrEqual(LEAST_READS);
    expect(reads).toBeLessThanOrEqual(100);
  });
});

describe("getDstTransitions reads only the year asked for", () => {
  it.each`
    timeZone               | year    | expected
    ${"America/Recife"}    | ${1}    | ${0}
    ${"America/Fortaleza"} | ${2004} | ${0}
    ${"America/Noronha"}   | ${2000} | ${3}
  `(
    "lists $expected changes for $timeZone in $year in at most 250 reads",
    ({ timeZone, year, expected }) => {
      const { answer, reads } = counted(() =>
        getDstTransitions(timeZone, year),
      );

      expect(answer).toHaveLength(expected);
      expect(reads).toBeGreaterThanOrEqual(LEAST_READS);
      expect(reads).toBeLessThanOrEqual(250);
    },
  );
});

// The cursor looks two years ahead, about 125 periods of 6 days.
describe("createLocalResolver reads only the years around the moment", () => {
  it("places 1850-01-01T00:00 in Asia/Gaza in at most 200 reads", () => {
    const resolve = createLocalResolver({
      timeZone: "Asia/Gaza",
      shiftNanoseconds: 0n,
    });
    const day = Temporal.PlainDate.from("1970-01-01").until("1850-01-01").days;
    const { answer, reads } = counted(() => resolve({ day, second: 0 }));

    expect(answer.kind).toBe("unique");
    expect(reads).toBeGreaterThanOrEqual(LEAST_READS);
    expect(reads).toBeLessThanOrEqual(200);
  });
});

// A span proven to hold no change is remembered, one per zone, and grows with the next that meets it.
describe("a limited search does not step twice over a span without changes", () => {
  /** The answer of `search`, and how many offsets it read. */
  function offsetReads<T>(search: () => T): { answer: T; reads: number } {
    const offset = vi.spyOn(
      Temporal.ZonedDateTime.prototype,
      "offsetNanoseconds",
      "get",
    );
    const answer = search();
    const reads = offset.mock.calls.length;
    offset.mockRestore();
    return { answer, reads };
  }

  it("answers a year inside two searched years at once (Asia/Tokyo)", () => {
    const start = at("2020-01-01T00:00:00Z", "Asia/Tokyo");
    const from = (days: bigint) =>
      Temporal.Instant.fromEpochNanoseconds(
        start.epochNanoseconds + days * DAY,
      ).toZonedDateTimeISO("Asia/Tokyo");
    const search = (days: bigint) =>
      zonedNextTransition(
        from(days),
        start.epochNanoseconds + (days + 366n) * DAY,
      );
    const first = offsetReads(() => search(0n));
    expect(first.answer).toBeNull();
    expect(first.reads).toBeGreaterThan(70);
    search(366n);

    const across = offsetReads(() => search(180n));
    expect(across.answer).toBeNull();
    // The value's own offset, which the caller passes in.
    expect(across.reads).toBeLessThanOrEqual(1);
  });

  it("still finds the changes at both ends of a remembered span (Asia/Kolkata)", () => {
    const day = (name: string) => at(`${name}T00:00:00Z`, "Asia/Kolkata");
    const start = day("1942-09-15");
    const until = day("1945-10-01").epochNanoseconds;
    expect(zonedNextTransition(start, until)).toBeNull();

    const next = zonedNextTransition(start, until + 30n * DAY);
    const previous = zonedPreviousTransition(
      start,
      start.epochNanoseconds - 30n * DAY,
    );
    expect(next?.toInstant().toString().slice(0, 10)).toBe("1945-10-14");
    expect(previous?.toInstant().toString().slice(0, 10)).toBe("1942-08-31");
  });
});
