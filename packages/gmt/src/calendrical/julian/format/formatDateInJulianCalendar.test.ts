import { describe, expect, it } from "vitest";
import { normalizeDateTime } from "../../../internal";
import { Temporal } from "../../../internal/temporal";
import { MustTestLocales } from "../../../test";
import { NON_STRINGS } from "../../../test/nonStrings";
import { formatDate } from "../../../plain/format/formatDate";
import { convertDateToJulianCalendar } from "../convert/convertDateToJulianCalendar";
import { formatDateInJulianCalendar } from "./formatDateInJulianCalendar";

const { enUS, deDE } = MustTestLocales;
const LONG_ERA = {
  year: "numeric",
  month: "long",
  day: "numeric",
  era: "short",
} as const;

/** The Gregorian date with the Julian date's own year, month and day, as a plain ISO string. */
function twinIsoOf(iso: string): string {
  const julian = convertDateToJulianCalendar(iso);
  if (julian === null) {
    throw new Error(`not a date: ${iso}`);
  }
  const year =
    julian.year < 0
      ? `-${String(-julian.year).padStart(6, "0")}`
      : String(julian.year).padStart(4, "0");

  return `${year}-${String(julian.month).padStart(2, "0")}-${String(julian.day).padStart(2, "0")}`;
}

const LOCALES = Object.values(MustTestLocales);

describe("formatDateInJulianCalendar", () => {
  // Expected text: Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC" }) on a Date
  // built with setUTCFullYear, which ECMA-402 ToLocalTime places on the proleptic Gregorian
  // calendar (checked for 1500-03-01 and 837-04-10, which print as written, not shifted); the
  // weekday is the real ISO date's.
  it.each`
    iso                | locale  | options                                                            | expected
    ${"2024-01-07"}    | ${enUS} | ${{ dateStyle: "full" }}                                           | ${"Sunday, December 25, 2023"}
    ${"2024-01-07"}    | ${enUS} | ${{ dateStyle: "long" }}                                           | ${"December 25, 2023"}
    ${"2024-01-07"}    | ${enUS} | ${undefined}                                                       | ${"12/25/2023"}
    ${"2024-01-07"}    | ${deDE} | ${{ dateStyle: "long" }}                                           | ${"25. Dezember 2023"}
    ${"1900-03-13"}    | ${enUS} | ${{ dateStyle: "full" }}                                           | ${"Tuesday, February 29, 1900"}
    ${"1900-03-13"}    | ${deDE} | ${{ dateStyle: "long" }}                                           | ${"29. Februar 1900"}
    ${"1582-10-14"}    | ${enUS} | ${{ dateStyle: "full" }}                                           | ${"Thursday, October 4, 1582"}
    ${"0837-04-14"}    | ${enUS} | ${{ dateStyle: "long" }}                                           | ${"April 10, 837"}
    ${"1500-03-11"}    | ${enUS} | ${{ dateStyle: "long" }}                                           | ${"March 1, 1500"}
    ${"0000-12-29"}    | ${enUS} | ${LONG_ERA}                                                        | ${"December 31, 1 BC"}
    ${"0000-12-29"}    | ${enUS} | ${{ dateStyle: "long" }}                                           | ${"December 31, 1"}
    ${"2024-01-07"}    | ${enUS} | ${LONG_ERA}                                                        | ${"December 25, 2023 AD"}
    ${"-271821-04-19"} | ${enUS} | ${{ dateStyle: "full" }}                                           | ${"Monday, November 19, 271817"}
    ${"2025-01-13"}    | ${enUS} | ${{ dateStyle: "full" }}                                           | ${"Monday, December 31, 2024"}
    ${"2024-01-07"}    | ${enUS} | ${{ weekday: "long" }}                                             | ${"Sunday"}
    ${"2024-01-07"}    | ${enUS} | ${{ month: "short", day: "numeric" }}                              | ${"Dec 25"}
    ${"2024-01-07"}    | ${enUS} | ${{ era: "long", year: "numeric", month: "long", day: "numeric" }} | ${"December 25, 2023 Anno Domini"}
    ${"0000-12-29"}    | ${enUS} | ${{ era: "long", year: "numeric", month: "long", day: "numeric" }} | ${"December 31, 1 Before Christ"}
    ${"2024-01-07"}    | ${enUS} | ${{}}                                                              | ${"12/25/2023"}
    ${"2024-01-07"}    | ${enUS} | ${{ calendar: undefined }}                                         | ${"12/25/2023"}
  `(
    "writes ISO $iso as '$expected' for $locale with $options",
    ({ iso, locale, options, expected }) => {
      expect(formatDateInJulianCalendar(iso, locale, options)).toBe(expected);
    },
  );

  // Julian day 28 or less, no weekday: the same words and digits as the Gregorian date of the
  // same year, month and day. The twin is formatted with `calendar: "gregory"`: the Julian
  // functions print a Gregorian-numbered year in every locale, while `formatDate` prints the
  // locale's default calendar (Persian for fa-IR, Buddhist for th-TH).
  it.each(LOCALES)("prints the Gregorian twin's text for %s", (locale) => {
    const options = { dateStyle: "long" } as const;

    expect(formatDateInJulianCalendar("2024-01-07", locale, options)).toBe(
      formatDate(twinIsoOf("2024-01-07"), locale, {
        ...options,
        calendar: "gregory",
      }),
    );
  });

  it.each(LOCALES)(
    "prints the day Gregorian February lacks from January for %s",
    (locale) => {
      const options = { dateStyle: "long", timeZone: "UTC" } as const;
      const formatter = new Intl.DateTimeFormat(locale, {
        ...options,
        calendar: "gregory",
      });
      const partsOf = (iso: string) =>
        formatter.formatToParts(
          Temporal.PlainDate.from(iso).toZonedDateTime("UTC").epochMilliseconds,
        );
      const january = partsOf("1900-01-29").find((p) => p.type === "day");
      // A Julian 29 February has the structure of the 28th with the 29th's day text.
      const expected = partsOf("1900-02-28")
        .map((p) => (p.type === "day" ? (january?.value ?? "") : p.value))
        .join("");

      expect(
        formatDateInJulianCalendar("1900-03-13", locale, { dateStyle: "long" }),
      ).toBe(normalizeDateTime(expected));
    },
  );

  it.each(LOCALES)(
    "contains the real date's weekday for %s with dateStyle full",
    (locale) => {
      const weekday = formatDate("1900-03-13", locale, { weekday: "long" });

      expect(
        formatDateInJulianCalendar("1900-03-13", locale, { dateStyle: "full" }),
      ).toContain(weekday);
    },
  );

  it.each`
    locale
    ${MustTestLocales.thTH}
    ${`${MustTestLocales.thTH}-u-ca-buddhist`}
  `("prints a Gregorian-numbered year for $locale", ({ locale }) => {
    expect(
      formatDateInJulianCalendar("2024-01-07", locale, { dateStyle: "long" }),
    ).toContain("2023");
  });

  it("prints ar-EG numbers in the locale's own digits", () => {
    expect(
      formatDateInJulianCalendar("2024-01-07", MustTestLocales.arEG, {
        dateStyle: "long",
      }),
    ).toBe(
      formatDate("2023-12-25", MustTestLocales.arEG, { dateStyle: "long" }),
    );
  });

  it("honours a -u-nu- key in the locale", () => {
    expect(
      formatDateInJulianCalendar("2024-01-07", "en-US-u-nu-arab", {
        dateStyle: "long",
      }),
    ).toBe(formatDate("2023-12-25", "en-US-u-nu-arab", { dateStyle: "long" }));
  });

  it("uses the first tag of a preference list", () => {
    expect(
      formatDateInJulianCalendar("2024-01-07", [deDE, enUS], {
        dateStyle: "long",
      }),
    ).toBe("25. Dezember 2023");
  });

  it("falls back to the default fields for options that are a string", () => {
    expect(formatDateInJulianCalendar("2024-01-07", enUS, "x" as never)).toBe(
      "12/25/2023",
    );
  });

  it.each`
    value                         | locale     | options                                 | label
    ${"2024-02-30"}               | ${enUS}    | ${undefined}                            | ${"an impossible date"}
    ${"2024-01-07T00:00"}         | ${enUS}    | ${undefined}                            | ${"a date-time"}
    ${"invalid"}                  | ${enUS}    | ${undefined}                            | ${"text that is no date"}
    ${"2024-01-07"}               | ${enUS}    | ${null}                                 | ${"null options"}
    ${"2024-01-07"}               | ${enUS}    | ${{ timeStyle: "short" }}               | ${"timeStyle"}
    ${"2024-01-07"}               | ${enUS}    | ${{ hour: "numeric" }}                  | ${"a time field"}
    ${"2024-01-07"}               | ${enUS}    | ${{ calendar: "julian" }}               | ${"calendar julian"}
    ${"2024-01-07"}               | ${enUS}    | ${{ calendar: "gregory" }}              | ${"calendar gregory"}
    ${"2024-01-07"}               | ${enUS}    | ${{ timeZone: "UTC" }}                  | ${"timeZone"}
    ${"2024-01-07"}               | ${enUS}    | ${{ minute: "numeric" }}                | ${"a minute field"}
    ${"2024-01-07"}               | ${enUS}    | ${{ second: "numeric" }}                | ${"a second field"}
    ${"2024-01-07"}               | ${enUS}    | ${{ dayPeriod: "long" }}                | ${"dayPeriod"}
    ${"2024-01-07"}               | ${enUS}    | ${{ fractionalSecondDigits: 3 }}        | ${"fractionalSecondDigits"}
    ${"2024-01-07"}               | ${enUS}    | ${{ calendar: "iso8601" }}              | ${"calendar iso8601"}
    ${"2024-01-07"}               | ${enUS}    | ${{ month: "huge" }}                    | ${"a bad month value"}
    ${"2024-01-07[u-ca=gregory]"} | ${enUS}    | ${undefined}                            | ${"an annotation"}
    ${"2024-01-07"}               | ${"en_US"} | ${undefined}                            | ${"a bad locale tag"}
    ${"2024-01-07"}               | ${enUS}    | ${{ dateStyle: "huge" }}                | ${"a bad dateStyle"}
    ${"2024-01-07"}               | ${enUS}    | ${{ dateStyle: "long", month: "long" }} | ${"a style beside a field"}
  `("returns an empty string for $label", ({ value, locale, options }) => {
    expect(formatDateInJulianCalendar(value, locale, options)).toBe("");
  });

  it("returns an empty string for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(formatDateInJulianCalendar(make() as never, enUS), kind).toBe("");
    }
  });
});
