import { describe, expect, it } from "vitest";
import { normalizeDateTime } from "../../../internal";
import { Temporal } from "../../../internal/temporal";
import { MustTestLocales } from "../../../test";
import { NON_STRINGS } from "../../../test/nonStrings";
import { formatDate } from "../../../plain/format/formatDate";
import { formatDateInRevisedJulianCalendar } from "./formatDateInRevisedJulianCalendar";

const { enUS, deDE } = MustTestLocales;
const LONG_ERA = {
  year: "numeric",
  month: "long",
  day: "numeric",
  era: "short",
} as const;
const FULL = { dateStyle: "full" } as const;
const LONG = { dateStyle: "long" } as const;
const LOCALES = Object.values(MustTestLocales);

// Expected text: the host's `gregory` words for the Revised Julian year, month and day (Node
// 26.12.1, ICU 78.3), the weekday from the real ISO date.
describe("formatDateInRevisedJulianCalendar", () => {
  it.each`
    iso                | locale  | options      | expected
    ${"2024-12-25"}    | ${enUS} | ${FULL}      | ${"Wednesday, December 25, 2024"}
    ${"2024-12-25"}    | ${enUS} | ${LONG}      | ${"December 25, 2024"}
    ${"2024-12-25"}    | ${deDE} | ${LONG}      | ${"25. Dezember 2024"}
    ${"2024-12-25"}    | ${enUS} | ${undefined} | ${"12/25/2024"}
    ${"2800-02-29"}    | ${enUS} | ${FULL}      | ${"Tuesday, March 1, 2800"}
    ${"2800-02-29"}    | ${deDE} | ${LONG}      | ${"1. März 2800"}
    ${"2800-02-29"}    | ${enUS} | ${undefined} | ${"3/1/2800"}
    ${"2900-02-28"}    | ${enUS} | ${FULL}      | ${"Sunday, February 29, 2900"}
    ${"2900-02-28"}    | ${deDE} | ${LONG}      | ${"29. Februar 2900"}
    ${"2900-02-28"}    | ${enUS} | ${undefined} | ${"2/29/2900"}
    ${"1600-02-29"}    | ${enUS} | ${FULL}      | ${"Tuesday, February 28, 1600"}
    ${"1500-03-01"}    | ${enUS} | ${FULL}      | ${"Thursday, February 29, 1500"}
    ${"1923-10-14"}    | ${enUS} | ${FULL}      | ${"Sunday, October 14, 1923"}
    ${"-271821-04-19"} | ${enUS} | ${FULL}      | ${"Monday, February 2, 271822"}
    ${"-271821-04-19"} | ${enUS} | ${LONG_ERA}  | ${"February 2, 271822 BC"}
    ${"-271821-04-19"} | ${deDE} | ${FULL}      | ${"Montag, 2. Februar 271822"}
    ${"+275760-09-13"} | ${enUS} | ${FULL}      | ${"Saturday, November 28, 275760"}
    ${"+275760-09-13"} | ${deDE} | ${LONG_ERA}  | ${"28. November 275760 n. Chr."}
  `(
    "writes ISO $iso as '$expected' for $locale with $options",
    ({ iso, locale, options, expected }) => {
      expect(formatDateInRevisedJulianCalendar(iso, locale, options)).toBe(
        expected,
      );
    },
  );

  // Revised Julian day 28 or less: the Gregorian twin (same year, month, day) as a plain ISO
  // string, written out from the oracle rows rather than read back from the function. The twin
  // is formatted with `calendar: "gregory"`: `formatDate` prints the locale's default calendar
  // (Persian for fa-IR, Buddhist for th-TH), the Revised Julian text a Gregorian-numbered year.
  it.each`
    iso             | twin
    ${"2024-12-25"} | ${"2024-12-25"}
    ${"1923-10-14"} | ${"1923-10-14"}
    ${"1600-02-29"} | ${"1600-02-28"}
    ${"2800-02-29"} | ${"2800-03-01"}
    ${"2800-03-01"} | ${"2800-03-02"}
  `("prints the Gregorian twin $twin's text for $iso", ({ iso, twin }) => {
    for (const locale of LOCALES) {
      expect(formatDateInRevisedJulianCalendar(iso, locale, LONG), locale).toBe(
        formatDate(twin, locale, { ...LONG, calendar: "gregory" }),
      );
    }
  });

  it.each`
    iso             | year
    ${"2900-02-28"} | ${"2900"}
    ${"1500-03-01"} | ${"1500"}
  `(
    "prints the 29 February day text from January for $iso",
    ({ iso, year }) => {
      for (const locale of LOCALES) {
        const formatter = new Intl.DateTimeFormat(locale, {
          ...LONG,
          calendar: "gregory",
          timeZone: "UTC",
        });
        const partsOf = (iso: string) =>
          formatter.formatToParts(
            Temporal.PlainDate.from(iso).toZonedDateTime("UTC")
              .epochMilliseconds,
          );
        const january = partsOf(`${year}-01-29`).find((p) => p.type === "day");
        // A Revised Julian 29 February has the structure of the 28th with the 29th's day text.
        const expected = partsOf(`${year}-02-28`)
          .map((p) => (p.type === "day" ? (january?.value ?? "") : p.value))
          .join("");

        expect(
          formatDateInRevisedJulianCalendar(iso, locale, LONG),
          locale,
        ).toBe(normalizeDateTime(expected));
      }
    },
  );

  it.each(LOCALES)(
    "contains the real date's weekday for %s with dateStyle full",
    (locale) => {
      const weekday = formatDate("2800-02-29", locale, { weekday: "long" });

      expect(
        formatDateInRevisedJulianCalendar("2800-02-29", locale, FULL),
      ).toContain(weekday);
    },
  );

  it.each`
    value                 | options                           | label
    ${"2024-02-30"}       | ${undefined}                      | ${"an impossible date"}
    ${"2024-12-25T00:00"} | ${undefined}                      | ${"a date-time"}
    ${"2024-12-25"}       | ${null}                           | ${"null options"}
    ${"2024-12-25"}       | ${{ timeStyle: "short" }}         | ${"timeStyle"}
    ${"2024-12-25"}       | ${{ calendar: "revised-julian" }} | ${"a calendar option"}
    ${"2024-12-25"}       | ${{ timeZone: "UTC" }}            | ${"timeZone"}
  `("returns an empty string for $label", ({ value, options }) => {
    expect(formatDateInRevisedJulianCalendar(value, enUS, options)).toBe("");
  });

  it("returns an empty string for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        formatDateInRevisedJulianCalendar(make() as never, enUS),
        kind,
      ).toBe("");
    }
  });
});
