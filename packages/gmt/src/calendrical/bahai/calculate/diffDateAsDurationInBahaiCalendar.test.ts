import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDate } from "../../../plain/calculate/addDate";
import { addDateInBahaiCalendar } from "./addDateInBahaiCalendar";
import { diffDateAsDurationInBahaiCalendar } from "./diffDateAsDurationInBahaiCalendar";

// Pairs whose add is clamped or equal are skipped, so most of the 300 must still be checked.
const MIN_CHECKED = 250;
const FIRST_EPOCH_DAY = 16_515;
const LAST_EPOCH_DAY = 85_910;
const isoOf = (epochDay: number): string =>
  addDate("1970-01-01", { days: epochDay });

describe("diffDateAsDurationInBahaiCalendar", () => {
  it.each`
    date1           | date2           | years             | months          | weeks          | days
    ${"2026-03-21"} | ${"2026-12-20"} | ${"P14M8D"}       | ${"P14M8D"}     | ${"P39W1D"}    | ${"P274D"}
    ${"2016-02-25"} | ${"2016-03-01"} | ${"P1M1D"}        | ${"P1M1D"}      | ${"P5D"}       | ${"P5D"}
    ${"2016-02-26"} | ${"2016-03-01"} | ${"P1M"}          | ${"P1M"}        | ${"P4D"}       | ${"P4D"}
    ${"2018-02-25"} | ${"2018-03-02"} | ${"P1M"}          | ${"P1M"}        | ${"P5D"}       | ${"P5D"}
    ${"2018-03-02"} | ${"2018-02-25"} | ${"-P1M"}         | ${"-P1M"}       | ${"-P5D"}      | ${"-P5D"}
    ${"2016-02-08"} | ${"2016-03-20"} | ${"P2M18D"}       | ${"P2M18D"}     | ${"P5W6D"}     | ${"P41D"}
    ${"2018-03-01"} | ${"2019-03-01"} | ${"P19M18D"}      | ${"P19M18D"}    | ${"P52W1D"}    | ${"P365D"}
    ${"2018-03-01"} | ${"2019-03-02"} | ${"P1Y1D"}        | ${"P20M1D"}     | ${"P52W2D"}    | ${"P366D"}
    ${"2018-03-01"} | ${"2022-03-01"} | ${"P4Y"}          | ${"P80M"}       | ${"P208W5D"}   | ${"P1461D"}
    ${"2019-03-01"} | ${"2018-03-01"} | ${"-P19M4D"}      | ${"-P19M4D"}    | ${"-P52W1D"}   | ${"-P365D"}
    ${"2018-03-20"} | ${"2019-03-20"} | ${"P1Y"}          | ${"P20M"}       | ${"P52W1D"}    | ${"P365D"}
    ${"2015-03-21"} | ${"2205-03-20"} | ${"P189Y19M18D"}  | ${"P3799M18D"}  | ${"P9913W4D"}  | ${"P69395D"}
    ${"2205-03-20"} | ${"2015-03-21"} | ${"-P189Y19M18D"} | ${"-P3799M18D"} | ${"-P9913W4D"} | ${"-P69395D"}
    ${"2026-12-20"} | ${"2026-12-20"} | ${"PT0S"}         | ${"PT0S"}       | ${"PT0S"}      | ${"PT0S"}
  `(
    "diffs $date1 to $date2 as $years, $months, $weeks and $days",
    ({ date1, date2, years, months, weeks, days }) => {
      expect(diffDateAsDurationInBahaiCalendar(date1, date2, "years")).toBe(
        years,
      );
      expect(diffDateAsDurationInBahaiCalendar(date1, date2, "months")).toBe(
        months,
      );
      expect(diffDateAsDurationInBahaiCalendar(date1, date2, "weeks")).toBe(
        weeks,
      );
      expect(diffDateAsDurationInBahaiCalendar(date1, date2, "days")).toBe(
        days,
      );
    },
  );

  it("accepts a singular unit", () => {
    expect(
      diffDateAsDurationInBahaiCalendar("2018-03-20", "2019-03-20", "year"),
    ).toBe("P1Y");
  });

  it.each`
    date1           | date2           | unit        | label
    ${"2014-06-01"} | ${"2014-06-01"} | ${"days"}   | ${"equal dates before the range"}
    ${"2205-03-21"} | ${"2205-03-21"} | ${"days"}   | ${"equal dates after the range"}
    ${"2014-06-01"} | ${"2026-12-20"} | ${"days"}   | ${"a first date before the range"}
    ${"2026-12-20"} | ${"2205-03-21"} | ${"days"}   | ${"a second date after the range"}
    ${"2026-12-20"} | ${"2027-01-01"} | ${"hours"}  | ${"a time unit"}
    ${"2026-12-20"} | ${"2027-01-01"} | ${"month "} | ${"a unit with a space"}
    ${"2024-02-30"} | ${"2026-12-20"} | ${"days"}   | ${"a first date that does not exist"}
    ${"2026-12-20"} | ${"2024-02-30"} | ${"days"}   | ${"a second date that does not exist"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(diffDateAsDurationInBahaiCalendar(date1, date2, unit)).toBe("");
  });

  it("returns '' for a date that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInBahaiCalendar(
          make() as string,
          "2026-12-20",
          "days",
        ),
        kind,
      ).toBe("");
    }
  });

  it.each(["years", "months", "weeks", "days"] as const)(
    "adding the %s difference to date1 gives date2 over 300 seeded pairs",
    (unit) => {
      let state = 4242;
      let checked = 0;
      const span = LAST_EPOCH_DAY - FIRST_EPOCH_DAY + 1;
      const next = (): string => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return isoOf(FIRST_EPOCH_DAY + Math.floor((state / 2 ** 32) * span));
      };
      for (let i = 0; i < 300; i++) {
        const a = next();
        const b = next();
        const diff = diffDateAsDurationInBahaiCalendar(a, b, unit);
        if (diff === "PT0S") {
          expect(a).toBe(b);
          continue;
        }
        const sign = diff.startsWith("-") ? -1 : 1;
        const fields = Object.fromEntries(
          [...diff.replace("-", "").matchAll(/(\d+)([YMWD])/g)].map(
            ([, n, u]) => [
              { Y: "years", M: "months", W: "weeks", D: "days" }[u],
              sign * Number(n),
            ],
          ),
        );
        // A clamp inside the add makes it inexact; the guarantee holds when the add is exact.
        const added = addDateInBahaiCalendar(a, fields, { overflow: "reject" });
        if (added !== "") {
          expect(added).toBe(b);
          checked++;
        }
      }
      expect(checked).toBeGreaterThanOrEqual(MIN_CHECKED);
    },
  );
});
