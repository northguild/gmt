import { describe, expect, it } from "vitest";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInArmenianCalendar } from "./addDateInArmenianCalendar";
import { diffDateAsDurationInArmenianCalendar } from "./diffDateAsDurationInArmenianCalendar";

// Of 300 seeded pairs, 284 or more are exact; 250 leaves room without letting skips hide a failure.
const MIN_CHECKED = 250;

describe("diffDateAsDurationInArmenianCalendar", () => {
  it.each`
    date1           | date2           | unit        | expected     | armenian
    ${"2027-07-15"} | ${"2027-07-21"} | ${"months"} | ${"P1M1D"}   | ${"1476 M12 30 -> 1477 M01 1"}
    ${"2027-07-20"} | ${"2027-07-25"} | ${"months"} | ${"P1M"}     | ${"1476 M13 5 -> 1477 M01 5"}
    ${"2027-07-15"} | ${"2027-07-20"} | ${"months"} | ${"P5D"}     | ${"M12 30 -> M13 5"}
    ${"2026-08-19"} | ${"2026-09-17"} | ${"months"} | ${"P29D"}    | ${"M01 30 -> M02 29"}
    ${"2026-08-19"} | ${"2027-07-20"} | ${"years"}  | ${"P11M5D"}  | ${"1476 M01 30 -> M13 5"}
    ${"2027-07-25"} | ${"2027-07-20"} | ${"months"} | ${"-P1M"}    | ${"backwards"}
    ${"2027-07-21"} | ${"2027-07-15"} | ${"months"} | ${"-P1M1D"}  | ${"backwards across the year"}
    ${"2027-07-20"} | ${"2026-07-21"} | ${"years"}  | ${"-P12M4D"} | ${"M13 5 back to M01 1"}
    ${"2027-07-20"} | ${"2028-07-14"} | ${"years"}  | ${"P12M25D"} | ${"M13 5 to 1477 M12 30"}
    ${"2026-07-21"} | ${"2027-07-21"} | ${"years"}  | ${"P1Y"}     | ${"one year"}
    ${"2026-07-21"} | ${"2027-07-20"} | ${"weeks"}  | ${"P52W"}    | ${"364 days"}
    ${"2026-07-21"} | ${"2027-07-20"} | ${"days"}   | ${"P364D"}   | ${"364 days"}
    ${"2026-12-18"} | ${"2026-12-18"} | ${"days"}   | ${"PT0S"}    | ${"equal"}
    ${"2026-07-21"} | ${"2027-07-21"} | ${"year"}   | ${"P1Y"}     | ${"singular unit"}
    ${"2026-07-21"} | ${"2027-07-21"} | ${"months"} | ${"P13M"}    | ${"13 months in a year"}
    ${"2026-12-18"} | ${"2028-01-17"} | ${"years"}  | ${"P1Y1M"}   | ${"1476 M06 1 -> 1477 M07 1"}
    ${"2027-07-20"} | ${"2026-07-21"} | ${"days"}   | ${"-P364D"}  | ${"backwards in days"}
    ${"2026-12-18"} | ${"2026-12-18"} | ${"months"} | ${"PT0S"}    | ${"equal, months"}
  `(
    "diffs $date1 to $date2 in $unit as $expected ($armenian)",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInArmenianCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it("counts the whole Temporal range in years as P547945Y3M6D", () => {
    expect(
      diffDateAsDurationInArmenianCalendar(
        "-271821-04-19",
        "+275760-09-13",
        "years",
      ),
    ).toBe("P547945Y3M6D");
  });

  it.each`
    date1           | date2           | unit        | label
    ${"2026-12-18"} | ${"2027-07-20"} | ${"hours"}  | ${"a time unit"}
    ${"2026-12-18"} | ${"2027-07-20"} | ${"month "} | ${"a unit with a space"}
    ${"2024-02-30"} | ${"2026-12-18"} | ${"days"}   | ${"a first date that does not exist"}
    ${"2026-12-18"} | ${"2024-02-30"} | ${"days"}   | ${"a second date that does not exist"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(diffDateAsDurationInArmenianCalendar(date1, date2, unit)).toBe("");
  });

  it("returns '' for a date that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInArmenianCalendar(
          make() as string,
          "2026-12-18",
          "days",
        ),
        kind,
      ).toBe("");
    }
  });

  it.each(["years", "months", "days"] as const)(
    "adding the %s difference to date1 gives date2 over 300 seeded pairs",
    (unit) => {
      let state = 4242;
      let checked = 0;
      const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY - 1;
      const next = (): string => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return isoDateString(
          MIN_EPOCH_DAY + 1 + Math.floor((state / 2 ** 32) * span),
        );
      };
      for (let i = 0; i < 300; i++) {
        const a = next();
        const b = next();
        const diff = diffDateAsDurationInArmenianCalendar(a, b, unit);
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
        const added = addDateInArmenianCalendar(a, fields, {
          overflow: "reject",
        });
        if (added !== "") {
          expect(added).toBe(b);
          checked++;
        }
      }
      // A skipped (clamped or equal) pair must not hide a failure: most pairs must be checked.
      expect(checked).toBeGreaterThanOrEqual(MIN_CHECKED);
    },
  );
});
