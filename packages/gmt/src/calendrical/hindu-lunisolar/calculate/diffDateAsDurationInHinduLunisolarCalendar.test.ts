import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { addDateInHinduLunisolarCalendar } from "./addDateInHinduLunisolarCalendar";
import { diffDateAsDurationInHinduLunisolarCalendar } from "./diffDateAsDurationInHinduLunisolarCalendar";

describe("diffDateAsDurationInHinduLunisolarCalendar", () => {
  it.each`
    date1           | date2                 | unit        | expected     | why
    ${"2025-10-22"} | ${"2026-11-10"}       | ${"years"}  | ${"P1Y"}     | ${"one year"}
    ${"2025-10-22"} | ${"2026-11-10"}       | ${"months"} | ${"P13M"}    | ${"a year with an adhika month"}
    ${"2026-05-02"} | ${"2026-06-01"}       | ${"years"}  | ${"P1M"}     | ${"one month"}
    ${"2026-03-20"} | ${"2027-04-07"}       | ${"years"}  | ${"P12M28D"} | ${"short of a year"}
    ${"2026-03-20"} | ${"2026-03-20"}       | ${"years"}  | ${"PT0S"}    | ${"the same day"}
    ${"2026-03-20"} | ${"2026-03-28"}       | ${"weeks"}  | ${"P1W1D"}   | ${"weeks"}
    ${"2026-03-28"} | ${"2026-03-20"}       | ${"days"}   | ${"-P8D"}    | ${"backwards"}
    ${"2026-03-20"} | ${"2026-03-28"}       | ${"day"}    | ${"P8D"}     | ${"a singular unit"}
    ${"1983-04-13"} | ${"2026-01-01"}       | ${"days"}   | ${""}        | ${"before the range"}
    ${"2026-01-01"} | ${"2123-03-28"}       | ${"days"}   | ${""}        | ${"after the range"}
    ${"2026-02-30"} | ${"2026-03-20"}       | ${"days"}   | ${""}        | ${"an impossible date"}
    ${"2026-03-20"} | ${"2026-03-20T00:00"} | ${"days"}   | ${""}        | ${"a date-time"}
    ${"2026-03-20"} | ${"2026-03-28"}       | ${"hours"}  | ${""}        | ${"a time unit"}
    ${"2026-03-20"} | ${"2026-03-28"}       | ${"tithis"} | ${""}        | ${"an unknown unit"}
  `(
    "measures $date1 to $date2 in $unit as '$expected' ($why)",
    ({ date1, date2, unit, expected }) => {
      expect(
        diffDateAsDurationInHinduLunisolarCalendar(date1, date2, unit),
      ).toBe(expected);
    },
  );

  it.each`
    unit
    ${"years"}
    ${"months"}
    ${"weeks"}
    ${"days"}
  `("adds its own result in $unit back to the second date", ({ unit }) => {
    const problems: string[] = [];
    for (let i = 0; i < 400; i++) {
      const start = epochDayOf(1983, 4, 14) + i * 127;
      const date1 = isoDateString(start);
      const date2 = isoDateString(start + ((i * 37) % 800));
      const duration = diffDateAsDurationInHinduLunisolarCalendar(
        date1,
        date2,
        unit,
      );
      const parts =
        /^(?:PT0S|P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?)$/.exec(
          duration,
        );
      const [years = 0, months = 0, weeks = 0, days = 0] = (parts ?? [])
        .slice(1)
        .map((part) => (part === undefined ? 0 : Number(part)));
      if (
        parts === null ||
        addDateInHinduLunisolarCalendar(date1, {
          years,
          months,
          weeks,
          days,
        }) !== date2
      ) {
        problems.push(`${date1} ${date2} ${duration}`);
      }
    }
    expect(problems).toEqual([]);
  });
});
