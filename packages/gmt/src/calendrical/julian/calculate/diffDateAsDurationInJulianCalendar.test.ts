import { describe, expect, it } from "vitest";
import { diffDateAsDuration } from "../../../plain/calculate/diffDateAsDuration";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInJulianCalendar } from "./addDateInJulianCalendar";
import { diffDateAsDurationInJulianCalendar } from "./diffDateAsDurationInJulianCalendar";

// Expected values are derived by hand from Intl era/monthCode §4.1.19 on the Julian fields.
describe("diffDateAsDurationInJulianCalendar", () => {
  it.each`
    date1           | date2           | years           | months         | weeks          | days          | julian
    ${"2024-03-13"} | ${"2025-03-13"} | ${"P11M30D"}    | ${"P11M30D"}   | ${"P52W1D"}    | ${"P365D"}    | ${"J 2024-02-29 -> J 2025-02-28"}
    ${"2024-02-13"} | ${"2024-03-13"} | ${"P29D"}       | ${"P29D"}      | ${"P4W1D"}     | ${"P29D"}     | ${"J 2024-01-31 -> J 2024-02-29"}
    ${"2023-02-13"} | ${"2023-03-14"} | ${"P1M1D"}      | ${"P1M1D"}     | ${"P4W1D"}     | ${"P29D"}     | ${"J 2023-01-31 -> J 2023-03-01"}
    ${"2024-01-07"} | ${"2025-01-07"} | ${"P1Y"}        | ${"P12M"}      | ${"P52W2D"}    | ${"P366D"}    | ${"J 2023-12-25 -> J 2024-12-25"}
    ${"1900-03-13"} | ${"1904-03-13"} | ${"P4Y"}        | ${"P48M"}      | ${"P208W5D"}   | ${"P1461D"}   | ${"J 1900-02-29 -> J 1904-02-29"}
    ${"2025-03-13"} | ${"2024-03-13"} | ${"-P11M28D"}   | ${"-P11M28D"}  | ${"-P52W1D"}   | ${"-P365D"}   | ${"J 2025-02-28 -> J 2024-02-29"}
    ${"2024-04-13"} | ${"2024-03-13"} | ${"-P1M"}       | ${"-P1M"}      | ${"-P4W3D"}    | ${"-P31D"}    | ${"J 2024-03-31 -> J 2024-02-29"}
    ${"1582-10-14"} | ${"2024-01-07"} | ${"P441Y2M21D"} | ${"P5294M21D"} | ${"P23022W3D"} | ${"P161157D"} | ${"J 1582-10-04 -> J 2023-12-25"}
    ${"0000-02-27"} | ${"0001-02-26"} | ${"P11M30D"}    | ${"P11M30D"}   | ${"P52W1D"}    | ${"P365D"}    | ${"J 0-02-29 -> J 1-02-28"}
    ${"2024-01-07"} | ${"2024-01-07"} | ${"PT0S"}       | ${"PT0S"}      | ${"PT0S"}      | ${"PT0S"}     | ${"equal dates"}
  `(
    "measures $date1 to $date2 as $years / $months / $weeks / $days ($julian)",
    ({ date1, date2, years, months, weeks, days }) => {
      expect(diffDateAsDurationInJulianCalendar(date1, date2, "years")).toBe(
        years,
      );
      expect(diffDateAsDurationInJulianCalendar(date1, date2, "months")).toBe(
        months,
      );
      expect(diffDateAsDurationInJulianCalendar(date1, date2, "weeks")).toBe(
        weeks,
      );
      expect(diffDateAsDurationInJulianCalendar(date1, date2, "days")).toBe(
        days,
      );
      expect(diffDateAsDurationInJulianCalendar(date1, date2, "year")).toBe(
        years,
      );
      expect(diffDateAsDurationInJulianCalendar(date1, date2, "day")).toBe(
        days,
      );
    },
  );

  it("counts the whole supported range as 200000001 days", () => {
    // Plain Temporal: PlainDate.until from -271821-04-19 to +275760-09-13 with largestUnit days.
    expect(
      diffDateAsDurationInJulianCalendar(
        "-271821-04-19",
        "+275760-09-13",
        "days",
      ),
    ).toBe("P200000001D");
    expect(
      diffDateAsDurationInJulianCalendar(
        "+275760-09-13",
        "-271821-04-19",
        "days",
      ),
    ).toBe("-P200000001D");
  });

  it("differs from diffDateAsDuration, which counts in the ISO calendar", () => {
    expect(diffDateAsDuration("2024-03-13", "2025-03-13", "years")).toBe("P1Y");
    expect(
      diffDateAsDurationInJulianCalendar("2024-03-13", "2025-03-13", "years"),
    ).toBe("P11M30D");
  });

  it.each`
    date1                 | date2           | unit         | label
    ${"2024-01-07"}       | ${"2025-01-07"} | ${"hours"}   | ${"a time unit"}
    ${"2024-01-07"}       | ${"2025-01-07"} | ${"decades"} | ${"an unknown unit"}
    ${"2024-01-07"}       | ${"2025-01-07"} | ${null}      | ${"a unit that is not a string"}
    ${"2024-01-07"}       | ${"2025-01-07"} | ${undefined} | ${"a missing unit"}
    ${"2024-01-07"}       | ${"2025-01-07"} | ${""}        | ${"an empty unit"}
    ${"2024-01-07"}       | ${"2025-01-07"} | ${"Years"}   | ${"a unit in capitals"}
    ${"2024-02-30"}       | ${"2025-01-07"} | ${"days"}    | ${"a first date that does not exist"}
    ${"2024-01-07"}       | ${"2025-02-30"} | ${"days"}    | ${"a second date that does not exist"}
    ${"2024-01-07T00:00"} | ${"2025-01-07"} | ${"days"}    | ${"a date-time"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(diffDateAsDurationInJulianCalendar(date1, date2, unit)).toBe("");
  });

  it("returns '' for a date that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInJulianCalendar(
          make() as string,
          "2024-01-07",
          "days",
        ),
        kind,
      ).toBe("");
    }
  });

  // Fixed-seed LCG over the whole supported range.
  describe("properties over 2000 fixed-seed pairs", () => {
    const pairs: [string, string][] = [];
    let state = 12345;
    const next = (): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state;
    };
    const dayInRange = (): number =>
      MIN_EPOCH_DAY +
      1 +
      Math.floor((next() / 2 ** 32) * (MAX_EPOCH_DAY - MIN_EPOCH_DAY - 1));
    for (let index = 0; index < 2000; index++) {
      pairs.push([isoDateString(dayInRange()), isoDateString(dayInRange())]);
    }

    it.each(["days", "weeks", "months", "years"] as const)(
      "adding the %s difference to date1 gives date2",
      (unit) => {
        for (const [a, b] of pairs) {
          const diff = diffDateAsDurationInJulianCalendar(a, b, unit);
          const fields = Object.fromEntries(
            [...diff.replace("-", "").matchAll(/(\d+)([YMWD])/g)].map(
              ([, n, u]) => [
                { Y: "years", M: "months", W: "weeks", D: "days" }[u],
                (diff.startsWith("-") ? -1 : 1) * Number(n),
              ],
            ),
          );
          if (diff === "PT0S") {
            expect(a).toBe(b);
          } else {
            expect(addDateInJulianCalendar(a, fields)).toBe(b);
          }
        }
      },
    );

    it.each(["days", "weeks"] as const)(
      "negating the order negates the %s difference",
      (unit) => {
        for (const [a, b] of pairs) {
          const forward = diffDateAsDurationInJulianCalendar(a, b, unit);
          const backward = diffDateAsDurationInJulianCalendar(b, a, unit);
          expect(backward).toBe(
            forward === "PT0S"
              ? "PT0S"
              : forward.startsWith("-")
                ? forward.slice(1)
                : `-${forward}`,
          );
        }
      },
    );
  });
});
