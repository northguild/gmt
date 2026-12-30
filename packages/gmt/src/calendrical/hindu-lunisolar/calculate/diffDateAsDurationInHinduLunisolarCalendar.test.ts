import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";
import { addDateInHinduLunisolarCalendar } from "./addDateInHinduLunisolarCalendar";
import { diffDateAsDurationInHinduLunisolarCalendar } from "./diffDateAsDurationInHinduLunisolarCalendar";

describe("diffDateAsDurationInHinduLunisolarCalendar", () => {
  it.each`
    date1           | date2                 | unit        | expected     | why
    ${"2025-10-22"} | ${"2026-11-10"}       | ${"years"}  | ${"P1Y"}     | ${"one year"}
    ${"2025-10-22"} | ${"2026-11-10"}       | ${"months"} | ${"P13M"}    | ${"a year with an adhika month"}
    ${"2026-05-02"} | ${"2026-06-01"}       | ${"years"}  | ${"P1M"}     | ${"one month"}
    ${"2026-03-20"} | ${"2027-04-07"}       | ${"years"}  | ${"P12M28D"} | ${"short of a year"}
    ${"1985-07-19"} | ${"1986-08-07"}       | ${"years"}  | ${"P1Y"}     | ${"the bright half of a leap month to the common month"}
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
      for (const reckoning of [
        "shaka-amanta",
        "vikram-kartikadi",
        "vikram-purnimanta",
      ] as const) {
        expect(
          diffDateAsDurationInHinduLunisolarCalendar(
            date1,
            date2,
            unit,
            reckoning,
          ),
        ).toBe(expected);
      }
    },
  );

  it.each`
    reckoning
    ${"shaka-amanta"}
    ${"vikram-kartikadi"}
  `(
    "measures the dark half of a leap month to the common month as a year in $reckoning",
    ({ reckoning }) => {
      expect(
        diffDateAsDurationInHinduLunisolarCalendar(
          "1985-08-01",
          "1986-08-20",
          "years",
          reckoning,
        ),
      ).toBe("P1Y");
    },
  );

  // Full moon to full moon, the dark half of the common month comes before the leap month, so the
  // same tithi of the common month is 12 months on and short of a year.
  it.each`
    date1           | date2           | expected
    ${"1985-08-01"} | ${"1986-07-22"} | ${"P12M"}
    ${"1985-08-01"} | ${"1986-08-20"} | ${"P1Y1M"}
    ${"2026-03-20"} | ${"2027-04-07"} | ${"P12M28D"}
  `(
    "measures $date1 to $date2 in full-moon years as $expected",
    ({ date1, date2, expected }) => {
      expect(
        diffDateAsDurationInHinduLunisolarCalendar(
          date1,
          date2,
          "year",
          "vikram-purnimanta",
        ),
      ).toBe(expected);
    },
  );

  const DURATION =
    /^(?:PT0S|(-)?P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?)$/;
  const FIRST = epochDayOf(1983, 4, 14);
  const LAST = epochDayOf(2123, 3, 27);

  // Pairs from a fixed multiplicative generator (Park and Miller, 1988), so every run is the same.
  it.each(
    (
      ["shaka-amanta", "vikram-kartikadi", "vikram-purnimanta"] as const
    ).flatMap((reckoning: HinduLunisolarReckoning) =>
      ["years", "months", "weeks", "days"].map((unit) => ({ reckoning, unit })),
    ),
  )(
    "adds its own $reckoning result in $unit back to the second date",
    ({ reckoning, unit }) => {
      const problems: string[] = [];
      let seed = 674;
      const nextDay = () => {
        seed = (seed * 48271) % 2147483647;

        return FIRST + (seed % (LAST - FIRST + 1));
      };
      for (let i = 0; i < 400; i++) {
        const [a, b] = [nextDay(), nextDay()];
        const date1 = isoDateString(a);
        const date2 = isoDateString(b);
        const duration = diffDateAsDurationInHinduLunisolarCalendar(
          date1,
          date2,
          unit as "years",
          reckoning,
        );
        const parts = DURATION.exec(duration);
        const sign = parts?.[1] === "-" ? -1 : 1;
        const [years = 0, months = 0, weeks = 0, days = 0] = (parts ?? [])
          .slice(2)
          .map((part) => (part === undefined ? 0 : sign * Number(part)));
        if (
          parts === null ||
          (sign === -1) !== b < a ||
          addDateInHinduLunisolarCalendar(
            date1,
            { years, months, weeks, days },
            reckoning,
          ) !== date2
        ) {
          problems.push(`${date1} ${date2} ${duration}`);
        }
      }
      expect(problems).toEqual([]);
    },
  );

  it.each`
    reckoning         | label
    ${undefined}      | ${"undefined"}
    ${null}           | ${"null"}
    ${"amanta"}       | ${"'amanta'"}
    ${"Shaka-amanta"} | ${"'Shaka-amanta'"}
  `("returns '' for the reckoning $label", ({ reckoning }) => {
    expect(
      diffDateAsDurationInHinduLunisolarCalendar(
        "2026-03-20",
        "2026-03-28",
        "days",
        reckoning,
      ),
    ).toBe("");
  });

  it("returns '' for a missing reckoning", () => {
    expect(
      (
        diffDateAsDurationInHinduLunisolarCalendar as (
          ...args: unknown[]
        ) => string
      )("2026-03-20", "2026-03-28", "days"),
    ).toBe("");
  });
});
