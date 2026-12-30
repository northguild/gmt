import { describe, expect, it } from "vitest";
import { normalizeRangeText } from "../../internal/normalizeDateTime";
import { hostFormatter, hostText } from "../../test/hostIntl";
import { Temporal } from "../../internal/temporal";
import { formatZonedRange } from "./formatZonedRange";

type Options = Intl.DateTimeFormatOptions;

/** The host's own range in the asked options, as the library normalises it. */
function engineRange(
  locale: string,
  options: Options,
  from: string,
  to: string,
): string {
  const [a, b] = [from, to].map((value) => Temporal.ZonedDateTime.from(value));
  const formatter = hostFormatter(locale, {
    ...options,
    timeZone: a!.timeZoneId,
  });
  return normalizeRangeText(
    formatter.formatRange(a!.epochMilliseconds, b!.epochMilliseconds),
    formatter,
  );
}

const TOKYO = [
  "2024-05-16T06:05:59+09:00[Asia/Tokyo]",
  "2024-05-16T09:50:59+09:00[Asia/Tokyo]",
] as const;

const NEW_YORK = [
  "2024-04-10T06:05:00-04:00[America/New_York]",
  "2024-04-11T06:05:00-04:00[America/New_York]",
] as const;

describe("formatZonedRange: the full time style keeps the full zone name", () => {
  it.each`
    locale  | dateStyle | name
    ${"en"} | ${"long"} | ${"Japan Standard Time"}
    ${"en"} | ${"full"} | ${"Japan Standard Time"}
    ${"fa"} | ${"long"} | ${"وقت عادی ژاپن"}
    ${"cs"} | ${"long"} | ${"japonský standardní čas"}
    ${"es"} | ${"long"} | ${"hora estándar de Japón"}
  `(
    "writes $name at both ends of a same-day range in $locale, dateStyle $dateStyle",
    ({ locale, dateStyle, name }) => {
      const out = formatZonedRange(...TOKYO, locale, {
        dateStyle,
        timeStyle: "full",
      });
      expect(out.split(name)).toHaveLength(3);
      expect(out).not.toContain("GMT");
    },
  );

  it("keeps the engine's short layout for a same-day range in en", () => {
    expect(
      formatZonedRange(...TOKYO, "en", {
        dateStyle: "long",
        timeStyle: "full",
      }),
    ).toBe(
      engineRange(
        "en",
        { dateStyle: "long", timeStyle: "long" },
        ...TOKYO,
      ).replaceAll("GMT+9", "Japan Standard Time"),
    );
  });

  it("writes each end's own name across a clock change", () => {
    const out = formatZonedRange(
      "2024-03-10T01:00:00-05:00[America/New_York]",
      "2024-03-10T04:00:00-04:00[America/New_York]",
      "en",
      { dateStyle: "long", timeStyle: "full" },
    );
    expect(out).toMatch(
      /1:00:00 AM Eastern Standard Time .*4:00:00 AM Eastern Daylight Time$/,
    );
  });
});

describe("formatZonedRange: an engine range that is right in the asked style is kept", () => {
  it.each`
    options
    ${{ month: "long", hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset" }}
    ${{ month: "long", hour: "numeric", dayPeriod: "short", timeZoneName: "longOffset" }}
    ${{ month: "short", hour: "numeric", timeZoneName: "shortOffset" }}
    ${{ month: "long", hour: "numeric", minute: "2-digit", timeZoneName: "longOffset" }}
  `(
    "keeps both dates for month $options.month, zone $options.timeZoneName and minute $options.minute",
    ({ options }) => {
      const engine = engineRange("en", options, ...NEW_YORK);
      const text = formatZonedRange(...NEW_YORK, "en", options);
      expect(text).toMatch(/10.* - .*11/);
      // Some engines leave the days out of an offset range: those are repaired.
      if (/10.* - .*11/.test(engine)) {
        expect(text).toBe(engine);
      }
    },
  );
});

/*
 * An engine has no range pattern for a flexible day period beside a zone name, so it joins the two
 * single dates, and the field that tells the two days apart is lost.
 */
describe("formatZonedRange: a range with an hour writes the date that tells its ends apart", () => {
  const at = (date: string, hour: string): string =>
    `${date}T${hour}:05:00-04:00[America/New_York]`;
  const FROM = at("2024-04-10", "06");

  it.each(
    [
      ["short", "EDT"],
      ["long", "Eastern Daylight Time"],
      ["shortGeneric", "ET"],
      ["longGeneric", "Eastern Time"],
      ["shortOffset", "GMT-4"],
      ["longOffset", "GMT-04:00"],
    ].flatMap(([timeZoneName, name]) =>
      ["short", "long", undefined].map((dayPeriod) => ({
        timeZoneName,
        name,
        dayPeriod,
      })),
    ),
  )(
    "with a $timeZoneName zone name and dayPeriod $dayPeriod",
    ({ timeZoneName, name, dayPeriod }) => {
      const of = (date: string, hour: string, options: object): string =>
        formatZonedRange(FROM, at(date, hour), "en", {
          ...options,
          hour: "numeric",
          dayPeriod,
          timeZoneName,
        } as Options).replaceAll(` ${name}`, "");
      const period = dayPeriod === undefined ? "AM" : "in the morning";
      const month = { month: "long" };
      expect([
        of("2024-04-11", "06", month),
        of("2024-04-11", "09", month),
        of("2024-05-22", "06", month),
        of("2025-04-23", "06", month),
        of("2024-05-22", "06", { weekday: "short" }),
        of("2025-04-10", "06", { month: "long", day: "numeric" }),
      ]).toEqual([
        `April 10 at 6 ${period} - April 11 at 6 ${period}`,
        `April 10 at 6 ${period} - April 11 at 9 ${period}`,
        `April 10 at 6 ${period} - May 22 at 6 ${period}`,
        `April 10, 2024 at 6 ${period} - April 23, 2025 at 6 ${period}`,
        `Wed, 4/10, 6 ${period} - Wed, 5/22, 6 ${period}`,
        `April 10, 2024 at 6 ${period} - April 10, 2025 at 6 ${period}`,
      ]);
    },
  );

  it("adds nothing to a year that already tells the ends apart", () => {
    expect(
      formatZonedRange(FROM, at("2025-04-23", "06"), "en", {
        year: "numeric",
        hour: "numeric",
        dayPeriod: "short",
        timeZoneName: "short",
      }),
    ).toBe("2024, 6 in the morning EDT - 2025, 6 in the morning EDT");
  });
});

describe("formatZonedRange: equal ends are written once", () => {
  it.each`
    at                                               | locale               | options
    ${"2024-04-10T18:05:59+02:00[Europe/Berlin]"}    | ${"en"}              | ${{ calendar: "iso8601", hour: "2-digit", second: "2-digit", timeZoneName: "long" }}
    ${"2018-04-04T04:37:00+13:00[Pacific/Apia]"}     | ${"tg-u-ca-iso8601"} | ${{ hour: "2-digit", second: "2-digit", timeZoneName: "shortOffset" }}
    ${"2024-05-16T06:05:59+09:00[Asia/Tokyo]"}       | ${"en"}              | ${{ dateStyle: "long", timeStyle: "full" }}
    ${"2024-04-10T06:05:00-04:00[America/New_York]"} | ${"en"}              | ${{ month: "long", hour: "numeric", timeZoneName: "longGeneric" }}
  `("writes $at once in $locale with $options", ({ at, locale, options }) => {
    expect(formatZonedRange(at, at, locale, options)).toBe(
      hostText(locale, options, at),
    );
  });
});

describe("formatZonedRange: a range the year check cannot read is not blank", () => {
  it("writes both ends of a Hebrew range whose zone names differ in shape", () => {
    const from = "1974-06-24T03:15:00+01:00[Africa/Casablanca]";
    const to = "1974-06-23T22:30:00+00:00[Africa/Casablanca]";
    const options = {
      year: "numeric",
      day: "numeric",
      hour: "2-digit",
      hour12: true,
      timeZoneName: "shortGeneric",
    } as const;
    expect(formatZonedRange(from, to, "ro-u-ca-hebrew", options)).toBe(
      `${hostText("ro-u-ca-hebrew", options, from)} - ${hostText("ro-u-ca-hebrew", options, to)}`,
    );
  });
});
