import { describe, expect, it } from "vitest";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";
import { addDateInHinduLunisolarCalendar } from "./addDateInHinduLunisolarCalendar";
import { subtractDateInHinduLunisolarCalendar } from "./subtractDateInHinduLunisolarCalendar";

describe("subtractDateInHinduLunisolarCalendar", () => {
  it.each`
    value           | units             | expected        | why
    ${"2026-11-10"} | ${{ months: 13 }} | ${"2025-10-22"} | ${"thirteen months"}
    ${"2026-05-02"} | ${{ years: 1 }}   | ${"2025-05-13"} | ${"one year"}
    ${"2026-03-20"} | ${{ days: 1 }}    | ${"2026-03-19"} | ${"one day"}
    ${"1983-04-14"} | ${{ days: 1 }}    | ${""}           | ${"before the first date"}
  `(
    "subtracts $units from $value, giving '$expected' ($why)",
    ({ value, units, expected }) => {
      for (const reckoning of [
        "shaka-amanta",
        "vikram-kartikadi",
        "vikram-purnimanta",
      ] as const) {
        expect(
          subtractDateInHinduLunisolarCalendar(value, units, reckoning),
        ).toBe(expected);
      }
    },
  );

  it.each`
    value           | units                       | negated                      | overflow
    ${"2026-05-17"} | ${{ years: 1 }}             | ${{ years: -1 }}             | ${"constrain"}
    ${"2026-05-17"} | ${{ years: 1 }}             | ${{ years: -1 }}             | ${"reject"}
    ${"2026-06-16"} | ${{ months: 2, weeks: 1 }}  | ${{ months: -2, weeks: -1 }} | ${"constrain"}
    ${"2026-03-20"} | ${{ years: -2, days: -40 }} | ${{ years: 2, days: 40 }}    | ${"reject"}
    ${"1985-08-01"} | ${{ years: 1 }}             | ${{ years: -1 }}             | ${"constrain"}
    ${"1984-01-19"} | ${{ years: -1 }}            | ${{ years: 1 }}              | ${"constrain"}
  `(
    "matches adding the negated $units to $value under $overflow",
    ({ value, units, negated, overflow }) => {
      for (const reckoning of ["shaka-amanta", "vikram-purnimanta"] as const) {
        expect(
          subtractDateInHinduLunisolarCalendar(value, units, reckoning, {
            overflow,
          }),
        ).toBe(
          addDateInHinduLunisolarCalendar(value, negated, reckoning, {
            overflow,
          }),
        );
      }
    },
  );

  it.each`
    reckoning              | expected
    ${"vikram-purnimanta"} | ${"1985-01-08"}
    ${"shaka-amanta"}      | ${"1985-01-07"}
    ${"vikram-kartikadi"}  | ${"1985-01-07"}
  `(
    "takes minus one year from 1984-01-19 to $expected in $reckoning",
    ({
      reckoning,
      expected,
    }: {
      reckoning: HinduLunisolarReckoning;
      expected: string;
    }) => {
      expect(
        subtractDateInHinduLunisolarCalendar(
          "1984-01-19",
          { years: -1 },
          reckoning,
        ),
      ).toBe(expected);
    },
  );

  it.each`
    value           | units                      | options                 | label
    ${"2026-02-30"} | ${{ days: 1 }}             | ${undefined}            | ${"an impossible date"}
    ${"2026-03-20"} | ${null}                    | ${undefined}            | ${"null units"}
    ${"2026-03-20"} | ${{ months: 1, days: -1 }} | ${undefined}            | ${"mixed signs"}
    ${"2026-03-20"} | ${{ days: 1 }}             | ${{ overflow: "wrap" }} | ${"an unknown overflow"}
  `("returns '' for $label", ({ value, units, options }) => {
    expect(
      subtractDateInHinduLunisolarCalendar(
        value,
        units,
        "vikram-purnimanta",
        options,
      ),
    ).toBe("");
  });

  it.each`
    reckoning         | label
    ${undefined}      | ${"undefined"}
    ${null}           | ${"null"}
    ${"amanta"}       | ${"'amanta'"}
    ${"Shaka-amanta"} | ${"'Shaka-amanta'"}
  `("returns '' for the reckoning $label", ({ reckoning }) => {
    expect(
      subtractDateInHinduLunisolarCalendar(
        "2026-03-20",
        { days: 1 },
        reckoning,
      ),
    ).toBe("");
  });

  it("returns '' for a missing reckoning", () => {
    expect(
      (subtractDateInHinduLunisolarCalendar as (...args: unknown[]) => string)(
        "2026-03-20",
        { days: 1 },
      ),
    ).toBe("");
  });

  it("returns '' for options that throw when read", () => {
    const options = {
      get overflow(): "constrain" {
        throw new Error("no");
      },
    };
    expect(
      subtractDateInHinduLunisolarCalendar(
        "2026-03-20",
        { days: 1 },
        "vikram-purnimanta",
        options,
      ),
    ).toBe("");
  });
});
