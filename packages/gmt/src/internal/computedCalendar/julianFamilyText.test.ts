import { describe, expect, it } from "vitest";
import { JULIAN_CALENDAR } from "./julian";
import type { JulianFamilyCalendar, JulianFamilyFields } from "./julianFamily";
import { formatJulianFamilyDate } from "./julianFamilyText";

/** A calendar that reports one fixed date wherever it is asked, to reach the edges of `Date`. */
function fixedCalendar(
  year: number,
  month: number,
  day: number,
): JulianFamilyCalendar {
  const fields: JulianFamilyFields = {
    year,
    month,
    monthCode: `M${String(month).padStart(2, "0")}`,
    day,
    dayOfYear: 1,
    daysInMonth: 31,
    daysInYear: 365,
    monthsInYear: 12,
    inLeapYear: false,
  };

  return { ...JULIAN_CALENDAR, fullFieldsAt: () => fields };
}

describe("formatJulianFamilyDate", () => {
  // Expected text: Intl.DateTimeFormat("en-US", { calendar: "gregory", timeZone: "UTC" }) on a
  // Date built with setUTCFullYear, the proleptic path ECMA-402 ToLocalTime defines; the weekday
  // is the real ISO date's, which the Gregorian twin does not share.
  it.each`
    iso             | options                  | expected
    ${"2024-01-07"} | ${{ dateStyle: "full" }} | ${"Sunday, December 25, 2023"}
    ${"1900-03-13"} | ${{ dateStyle: "full" }} | ${"Tuesday, February 29, 1900"}
    ${"1582-10-14"} | ${{ dateStyle: "full" }} | ${"Thursday, October 4, 1582"}
    ${"1500-03-11"} | ${{ dateStyle: "long" }} | ${"March 1, 1500"}
    ${"0837-04-14"} | ${{ dateStyle: "long" }} | ${"April 10, 837"}
  `(
    "writes ISO $iso as '$expected' for en-US $options through the Julian calendar",
    ({ iso, options, expected }) => {
      expect(
        formatJulianFamilyDate(JULIAN_CALENDAR, iso, "en-US", options),
      ).toBe(expected);
    },
  );

  it("takes a Gregorian twin 400 years nearer when it lies before the Date range", () => {
    expect(
      formatJulianFamilyDate(
        fixedCalendar(-271821, 4, 19),
        "-271821-04-19",
        "en-US",
        { dateStyle: "full" },
      ),
    ).toBe("Monday, April 19, 271822");
  });

  it("takes a Gregorian twin 400 years nearer when it lies after the Date range", () => {
    expect(
      formatJulianFamilyDate(
        fixedCalendar(275760, 10, 13),
        "+275760-09-13",
        "en-US",
        { dateStyle: "full" },
      ),
    ).toBe("Saturday, October 13, 275760");
  });

  it("returns an empty string for a value that is not an ISO date", () => {
    expect(
      formatJulianFamilyDate(JULIAN_CALENDAR, "2024-02-30", "en-US", {}),
    ).toBe("");
  });
});
