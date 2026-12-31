import { describe, expect, it } from "vitest";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInRevisedJulianCalendar } from "./addDateInRevisedJulianCalendar";
import { diffDateAsDurationInRevisedJulianCalendar } from "./diffDateAsDurationInRevisedJulianCalendar";

describe("diffDateAsDurationInRevisedJulianCalendar", () => {
  it.each`
    date1           | date2           | years           | months         | weeks          | days          | rj
    ${"2900-02-28"} | ${"2901-02-28"} | ${"P11M30D"}    | ${"P11M30D"}   | ${"P52W1D"}    | ${"P365D"}    | ${"RJ 2900-02-29 -> 2901-02-28"}
    ${"2901-02-28"} | ${"2900-02-28"} | ${"-P11M28D"}   | ${"-P11M28D"}  | ${"-P52W1D"}   | ${"-P365D"}   | ${"reverse"}
    ${"2024-12-25"} | ${"2800-12-24"} | ${"P776Y"}      | ${"P9312M"}    | ${"P40489W4D"} | ${"P283427D"} | ${"RJ 2024-12-25 -> 2800-12-25"}
    ${"1500-03-01"} | ${"1600-02-29"} | ${"P99Y11M30D"} | ${"P1199M30D"} | ${"P5217W5D"}  | ${"P36524D"}  | ${"RJ 1500-02-29 -> 1600-02-28"}
    ${"2800-02-28"} | ${"2800-02-29"} | ${"P1D"}        | ${"P1D"}       | ${"P1D"}       | ${"P1D"}      | ${"RJ 2800-02-28 -> 2800-03-01"}
    ${"2024-12-25"} | ${"2024-12-25"} | ${"PT0S"}       | ${"PT0S"}      | ${"PT0S"}      | ${"PT0S"}     | ${"equal dates"}
  `(
    "measures $date1 to $date2 as $years / $months / $weeks / $days ($rj)",
    ({ date1, date2, years, months, weeks, days }) => {
      expect(
        diffDateAsDurationInRevisedJulianCalendar(date1, date2, "years"),
      ).toBe(years);
      expect(
        diffDateAsDurationInRevisedJulianCalendar(date1, date2, "months"),
      ).toBe(months);
      expect(
        diffDateAsDurationInRevisedJulianCalendar(date1, date2, "weeks"),
      ).toBe(weeks);
      expect(
        diffDateAsDurationInRevisedJulianCalendar(date1, date2, "days"),
      ).toBe(days);
    },
  );

  it.each`
    date1           | date2           | unit
    ${"2024-02-30"} | ${"2024-12-25"} | ${"days"}
    ${"2024-12-25"} | ${"2024-02-30"} | ${"days"}
    ${"2024-12-25"} | ${"2025-12-25"} | ${"hours"}
  `("returns '' for $date1, $date2, $unit", ({ date1, date2, unit }) => {
    expect(diffDateAsDurationInRevisedJulianCalendar(date1, date2, unit)).toBe(
      "",
    );
  });

  it("returns '' for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInRevisedJulianCalendar(
          make() as never,
          "2024-12-25",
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
          const diff = diffDateAsDurationInRevisedJulianCalendar(a, b, unit);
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
            expect(addDateInRevisedJulianCalendar(a, fields)).toBe(b);
          }
        }
      },
    );

    it.each(["days", "weeks"] as const)(
      "negating the order negates the %s difference",
      (unit) => {
        for (const [a, b] of pairs) {
          const forward = diffDateAsDurationInRevisedJulianCalendar(a, b, unit);
          const backward = diffDateAsDurationInRevisedJulianCalendar(
            b,
            a,
            unit,
          );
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

  it("measures the whole supported range in days", () => {
    expect(
      diffDateAsDurationInRevisedJulianCalendar(
        "-271821-04-19",
        "+275760-09-13",
        "days",
      ),
    ).toBe("P200000001D");
  });
});
