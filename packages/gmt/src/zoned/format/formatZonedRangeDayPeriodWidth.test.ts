import { describe, expect, it } from "vitest";
import { formatDateTimeRange } from "../../plain/format/formatDateTimeRange";
import { normalizeDateTime } from "../../internal/normalizeDateTime";
import { Temporal } from "../../internal/temporal";
import { formatZonedRange } from "./formatZonedRange";

type Options = Intl.DateTimeFormatOptions;

/** The word the host's single text of a UTC wall-clock time has for its day period. */
function periodWord(locale: string, options: Options, at: string): string {
  const parts = new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: "UTC",
  }).formatToParts(
    Temporal.PlainDateTime.from(at).toZonedDateTime("UTC").epochMilliseconds,
  );
  return normalizeDateTime(
    parts.find((part) => part.type === "dayPeriod")!.value,
  );
}

const hourPeriod = { hour: "numeric", dayPeriod: "long" } as const;

// ECMA-402 PartitionDateTimeRangePattern: each end of a range holds every field its own single
// text holds, in the width asked for.
describe("a range writes the day period in the width a single date does", () => {
  it.each`
    locale          | from                     | to
    ${"ar"}         | ${"2024-07-25T06:05:00"} | ${"2024-07-25T21:15:00"}
    ${"el"}         | ${"2024-07-25T06:05:00"} | ${"2024-07-25T21:15:00"}
    ${"bn"}         | ${"2024-07-25T06:05:00"} | ${"2024-07-25T21:15:00"}
    ${"zh-SG"}      | ${"2024-07-25T06:05:00"} | ${"2024-07-25T21:15:00"}
    ${"zh-MY"}      | ${"2024-07-25T06:05:00"} | ${"2024-07-25T21:15:00"}
    ${"zh-Hans-HK"} | ${"2024-07-25T06:05:00"} | ${"2024-07-25T21:15:00"}
    ${"ms"}         | ${"2024-07-25T00:00:00"} | ${"2024-07-25T01:00:00"}
    ${"ur"}         | ${"2024-07-25T00:00:00"} | ${"2024-07-25T01:00:00"}
    ${"hi-Latn"}    | ${"2024-07-25T00:00:00"} | ${"2024-07-25T04:00:00"}
    ${"sd"}         | ${"2024-07-25T00:00:00"} | ${"2024-07-25T01:00:00"}
    ${"csw"}        | ${"2024-07-25T00:00:00"} | ${"2024-07-25T01:00:00"}
    ${"doi"}        | ${"2024-07-25T00:00:00"} | ${"2024-07-25T13:00:00"}
  `(
    "formatDateTimeRange in $locale from $from to $to",
    ({ locale, from, to }) => {
      const out = formatDateTimeRange(from, to, locale, hourPeriod);
      expect(out).toContain(periodWord(locale, hourPeriod, from));
      expect(out).toContain(periodWord(locale, hourPeriod, to));
      expect(
        formatZonedRange(
          `${from}+00:00[UTC]`,
          `${to}+00:00[UTC]`,
          locale,
          hourPeriod,
        ),
      ).toBe(out);
    },
  );

  it("keeps the engine's shared period in en", () => {
    expect(
      formatDateTimeRange(
        "2024-07-25T06:05:00",
        "2024-07-25T09:15:00",
        "en",
        hourPeriod,
      ),
    ).toBe("6 - 9 in the morning");
  });
});

describe("a day period without an hour is written for both ends", () => {
  const options = { year: "numeric", dayPeriod: "short" } as const;

  it.each`
    from                     | to                       | expected
    ${"2024-04-27T18:59:00"} | ${"2024-04-29T05:59:00"} | ${"2024, in the evening - 2024, in the morning"}
    ${"2024-04-27T05:59:00"} | ${"2024-04-29T06:59:00"} | ${"2024, in the morning"}
  `(
    "formatDateTimeRange and formatZonedRange from $from to $to",
    ({ from, to, expected }) => {
      expect(formatDateTimeRange(from, to, "en", options)).toBe(expected);
      expect(
        formatZonedRange(
          `${from}+00:00[UTC]`,
          `${to}+00:00[UTC]`,
          "en",
          options,
        ),
      ).toBe(expected);
    },
  );
});
