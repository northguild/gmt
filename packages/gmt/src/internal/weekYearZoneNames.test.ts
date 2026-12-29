import { describe, expect, it } from "vitest";
import { formatZonedDateTime } from "../zoned/format/formatZonedDateTime";
import { cachedFormatter } from "./formatterCache";
import { Temporal } from "./temporal";

const epoch = (instant: string): number =>
  Temporal.Instant.from(instant).epochMilliseconds;

/*
 * A zone name with digits (a local mean time offset, a summer time offset) has a different number
 * of digit runs than the name on the dates the week-year guard reads a formatter at. The digits of
 * a zone name never count, so the guard reads the same text on every date.
 */
describe("D24: a zone name with digits", () => {
  // `year` is the calendar year Temporal gives for the date; the rest is the engine's gl layout.
  it.each`
    calendar      | timeStyle | timeZone                 | instant                   | expected                                                      | zone
    ${"hebrew"}   | ${"long"} | ${"Asia/Tokyo"}          | ${"1800-07-01T12:00:00Z"} | ${"martes, 8 de Tamuz de 5560 AM, 21:18:59 GMT+9:18:59"}      | ${"GMT+9:18:59"}
    ${"buddhist"} | ${"full"} | ${"America/New_York"}    | ${"1800-12-30T17:00:00Z"} | ${"martes, 30 de decembro de 2343 BE, 12:03:58 GMT-04:56:02"} | ${"GMT-04:56:02"}
    ${"japanese"} | ${"long"} | ${"Australia/Lord_Howe"} | ${"2024-07-01T12:00:00Z"} | ${"luns, 1 de xullo de 6 Reiwa, 22:30:00 GMT+10:30"}          | ${"GMT+10:30"}
  `(
    "writes the $calendar year beside $zone in format and in the parts",
    ({ calendar, timeStyle, timeZone, instant, expected, zone }) => {
      const formatter = cachedFormatter(
        "DateTimeFormat",
        `gl-u-ca-${calendar}`,
        { dateStyle: "full", timeStyle, timeZone },
      );
      const ms = epoch(instant);
      const parts = formatter.formatToParts(ms);

      expect(formatter.format(ms)).toBe(expected);
      expect(parts.map((part) => part.value).join("")).toBe(expected);
      expect(parts.find((part) => part.type === "timeZoneName")?.value).toBe(
        zone,
      );
    },
  );

  it.each`
    value                                            | timeStyle | expected
    ${"2045-12-04T10:20:30+02:00[Asia/Jerusalem]"}   | ${"long"} | ${"luns, 25 de Kislev de 5806 AM, 10:20:30 GMT+2"}
    ${"+084610-09-26T10:20:30+01:00[Europe/London]"} | ${"full"} | ${"mércores, 2 de Tishri de 88370 AM, 10:20:30 hora de verán británica"}
    ${"-005000-06-15T10:20:30+09:18:59[Asia/Tokyo]"} | ${"full"} | ${"domingo, 15 de Tamuz de -1240 AM, 10:20:30 GMT+09:18:59"}
  `(
    "writes the gl Hebrew date and zone of $value",
    ({ value, timeStyle, expected }) => {
      expect(
        formatZonedDateTime(value, "gl-u-ca-hebrew", {
          dateStyle: "full",
          timeStyle,
        }),
      ).toBe(expected);
    },
  );

  it("writes the two-digit my Buddhist year beside a local mean time zone", () => {
    const formatter = cachedFormatter("DateTimeFormat", "my-u-ca-buddhist", {
      year: "2-digit",
      month: "numeric",
      day: "numeric",
      timeZoneName: "short",
      timeZone: "America/New_York",
    });

    // 1800-12-30 is 2343 BE; the week-year would give 01.
    expect(formatter.format(epoch("1800-12-30T17:00:00Z"))).toBe(
      "BE ၃၀/၁၂/၄၃ GMT-၄:၅၆:၀၂",
    );
  });
});
