import { Temporal } from "./temporal";
import { describe, expect, it } from "vitest";
import { formatZonedRange } from "../zoned/format/formatZonedRange";
import { writeZone } from "./rangeZoneName";

/*
 * A stand-in range is formatted in UTC, and its zone name is then written as the true instants'.
 * The expected text is the engine's own range in the true zone (ECMA-402
 * PartitionDateTimeRangePattern compares no zone name, so the layout is the same). New York moves
 * from EST to EDT at 07:00 UTC on 2024-03-10.
 */

const ZONE = "America/New_York";

const epochMs = (iso: string): number =>
  Temporal.Instant.from(iso).epochMilliseconds;

/** The range as written from its UTC stand-in: the same wall-clock times, in UTC. */
function written(
  locale: string,
  options: Intl.DateTimeFormatOptions,
  [a, b]: readonly [number, number],
  rewrite: (text: string) => string = (text) => text,
): string | null {
  const real = new Intl.DateTimeFormat(locale, { ...options, timeZone: ZONE });
  const twin = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  const [x, y] = [a, b].map(
    (ms) =>
      Temporal.Instant.fromEpochMilliseconds(ms)
        .toZonedDateTimeISO(ZONE)
        .toPlainDateTime()
        .toZonedDateTime("UTC").epochMilliseconds,
  ) as [number, number];
  return writeZone(
    {
      options: { ...options, timeZone: ZONE },
      resolved: real.resolvedOptions(),
      twin: () => twin,
      parts: (ms) => real.formatToParts(ms),
    },
    rewrite(twin.formatRange(x, y)),
    [x, y],
    a,
    b,
  );
}

/** 01:00 EST to 04:00 EDT on one day. */
const ONE_DAY = [
  epochMs("2024-03-10T06:00:00Z"),
  epochMs("2024-03-10T08:00:00Z"),
] as const;

/** 10:00 EST on 9 March to 10:00 EDT on 11 March. */
const TWO_DAYS = [
  epochMs("2024-03-09T15:00:00Z"),
  epochMs("2024-03-11T14:00:00Z"),
] as const;

/** 01:30 EDT to 01:30 EST: the clock goes back, so only the zone name differs. */
const CLOCK_BACK = [
  epochMs("2024-11-03T05:30:00Z"),
  epochMs("2024-11-03T06:30:00Z"),
] as const;

/** 00:30 EST to 10:00 EDT on one day. */
const SPRING_DAY = [
  epochMs("2024-03-10T05:30:00Z"),
  epochMs("2024-03-10T14:00:00Z"),
] as const;

/** 10 February (EST) to 9 April (EDT) 2024. */
const TWO_MONTHS = [
  epochMs("2024-02-10T15:00:00Z"),
  epochMs("2024-04-09T14:00:00Z"),
] as const;

describe("writeZone across a daylight-saving change", () => {
  it.each`
    label                   | locale                | options                                                                                       | instants
    ${"two days"}           | ${"en"}               | ${{ day: "numeric", hour: "numeric", timeZoneName: "short" }}                                 | ${TWO_DAYS}
    ${"two days"}           | ${"en"}               | ${{ timeStyle: "long", dateStyle: "medium" }}                                                 | ${TWO_DAYS}
    ${"one day"}            | ${"en"}               | ${{ hour: "numeric", timeZoneName: "short" }}                                                 | ${ONE_DAY}
    ${"one day"}            | ${"zh"}               | ${{ hour: "numeric", timeZoneName: "short" }}                                                 | ${ONE_DAY}
    ${"one day"}            | ${"en"}               | ${{ hour: "numeric", minute: "2-digit", timeZoneName: "long" }}                               | ${ONE_DAY}
    ${"one day"}            | ${"en"}               | ${{ day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "long" }}               | ${ONE_DAY}
    ${"a repeated hour"}    | ${"en"}               | ${{ hour: "numeric", minute: "2-digit", timeZoneName: "short" }}                              | ${CLOCK_BACK}
    ${"a repeated hour"}    | ${"zh"}               | ${{ hour: "numeric", timeZoneName: "short" }}                                                 | ${CLOCK_BACK}
    ${"one printed day"}    | ${"en"}               | ${{ year: "numeric", month: "long", day: "numeric", timeZoneName: "short" }}                  | ${SPRING_DAY}
    ${"one printed year"}   | ${"en"}               | ${{ year: "numeric", timeZoneName: "short" }}                                                 | ${TWO_MONTHS}
    ${"one printed year"}   | ${"ja"}               | ${{ year: "numeric", timeZoneName: "long" }}                                                  | ${TWO_MONTHS}
    ${"a day and its time"} | ${"vi"}               | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", timeZoneName: "short" }} | ${ONE_DAY}
    ${"a day and its time"} | ${"ee"}               | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", timeZoneName: "short" }} | ${ONE_DAY}
    ${"a day and its time"} | ${"vi-u-ca-buddhist"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", timeZoneName: "short" }} | ${ONE_DAY}
    ${"full date and time"} | ${"oc"}               | ${{ dateStyle: "full", timeStyle: "full" }}                                                   | ${ONE_DAY}
    ${"full date and time"} | ${"eo"}               | ${{ dateStyle: "full", timeStyle: "full" }}                                                   | ${ONE_DAY}
  `(
    "writes the engine's $locale range of $label with $options",
    ({ locale, options, instants }) => {
      expect(written(locale, options, instants)).toBe(
        new Intl.DateTimeFormat(locale, {
          ...options,
          timeZone: ZONE,
        }).formatRange(...(instants as [number, number])),
      );
    },
  );
});

describe("writeZone on a text whose years are written over", () => {
  // The repairs write the true year over the stand-ins' one before the zone name is written.
  it.each`
    locale  | options
    ${"zh"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "shortOffset" }}
    ${"zh"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", timeZoneName: "short" }}
    ${"vi"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", timeZoneName: "short" }}
  `(
    "names the zone the engine names in $locale with $options",
    ({ locale, options }) => {
      const year = (text: string) => text.replace("2024", "1824");
      expect(written(locale, options, ONE_DAY, year)).toBe(
        year(
          new Intl.DateTimeFormat(locale, {
            ...options,
            timeZone: ZONE,
          }).formatRange(...ONE_DAY),
        ),
      );
    },
  );
});

describe("zone name of a range that prints one date in two zones", () => {
  // An engine that miscounts these hebrew dates takes the repair; the others answer natively.
  it.each`
    from                           | to                             | options                                                                      | expected
    ${"2046-11-04T01:30:00-04:00"} | ${"2046-11-04T01:30:00-05:00"} | ${{ hour: "numeric", minute: "2-digit", timeZoneName: "short" }}             | ${"1:30 AM EDT"}
    ${"2045-11-10T10:20:30-05:00"} | ${"2046-04-09T10:20:30-04:00"} | ${{ year: "numeric", timeZoneName: "short" }}                                | ${"5806, EST"}
    ${"2046-03-11T00:30:00-05:00"} | ${"2046-03-11T10:00:00-04:00"} | ${{ year: "numeric", month: "long", day: "numeric", timeZoneName: "short" }} | ${"3 Adar II 5806 at EST"}
  `(
    "names the start's zone in $expected",
    ({ from, to, options, expected }) => {
      expect(
        formatZonedRange(
          `${from}[${ZONE}]`,
          `${to}[${ZONE}]`,
          "en-u-ca-hebrew",
          options,
        ),
      ).toBe(expected);
    },
  );
});

describe("a repaired range with its date, hour and one zone name", () => {
  // The true 9 Adar II 88369; a miscounting engine's own range reads the 8th.
  it.each`
    locale              | expected
    ${"vi-u-ca-hebrew"} | ${"01h-03h GMT-4 9 Adar II, 88369 AM"}
  `("names the zone the engine names in $locale", ({ locale, expected }) => {
    expect(
      formatZonedRange(
        `+084610-03-11T01:30:00-05:00[${ZONE}]`,
        `+084610-03-11T03:30:00-04:00[${ZONE}]`,
        locale,
        {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "numeric",
          timeZoneName: "short",
        },
      ),
    ).toBe(expected);
  });
});
