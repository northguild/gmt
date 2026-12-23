import { describe, expect, it } from "vitest";
import { Temporal } from "../../../internal/temporal";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToKhmerLunarCalendar } from "../convert/convertDateToKhmerLunarCalendar";
import { addDateInKhmerLunarCalendar } from "./addDateInKhmerLunarCalendar";
import { diffDateAsDurationInKhmerLunarCalendar } from "./diffDateAsDurationInKhmerLunarCalendar";

describe("diffDateAsDurationInKhmerLunarCalendar", () => {
  it.each`
    date1           | date2           | unit        | expected   | why
    ${"2025-11-21"} | ${"2026-12-10"} | ${"years"}  | ${"P1Y"}   | ${"M01 1 to M01 1"}
    ${"2025-11-21"} | ${"2026-12-10"} | ${"months"} | ${"P13M"}  | ${"a leap-month year has 13 months"}
    ${"2026-12-10"} | ${"2025-11-21"} | ${"months"} | ${"-P13M"} | ${"backwards"}
    ${"2026-06-29"} | ${"2027-07-18"} | ${"years"}  | ${"P1Y"}   | ${"M07L 15 to M08 15"}
    ${"2026-06-29"} | ${"2026-07-29"} | ${"months"} | ${"P1M"}   | ${"M07L to M08"}
    ${"2026-06-14"} | ${"2026-06-30"} | ${"weeks"}  | ${"P2W2D"} | ${"16 days"}
    ${"2026-06-14"} | ${"2026-06-30"} | ${"days"}   | ${"P16D"}  | ${"16 days"}
    ${"2025-11-21"} | ${"2026-12-10"} | ${"year"}   | ${"P1Y"}   | ${"singular unit"}
    ${"2025-11-21"} | ${"2026-12-10"} | ${"month"}  | ${"P13M"}  | ${"singular unit"}
    ${"2026-06-14"} | ${"2026-06-30"} | ${"week"}   | ${"P2W2D"} | ${"singular unit"}
    ${"2026-06-14"} | ${"2026-06-30"} | ${"day"}    | ${"P16D"}  | ${"singular unit"}
    ${"2026-12-22"} | ${"2026-12-22"} | ${"years"}  | ${"PT0S"}  | ${"equal"}
    ${"2026-12-22"} | ${"2026-12-22"} | ${"months"} | ${"PT0S"}  | ${"equal"}
    ${"2026-12-22"} | ${"2026-12-22"} | ${"weeks"}  | ${"PT0S"}  | ${"equal"}
    ${"2026-12-22"} | ${"2026-12-22"} | ${"days"}   | ${"PT0S"}  | ${"equal"}
  `(
    "diffs $date1 to $date2 in $unit as $expected ($why)",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInKhmerLunarCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it.each`
    date1                          | date2              | unit         | label
    ${"1912-12-09"}                | ${"1912-12-11"}    | ${"days"}    | ${"a first date before the range"}
    ${"1912-12-11"}                | ${"1912-12-09"}    | ${"months"}  | ${"a second date before the range"}
    ${"-271821-04-19"}             | ${"2026-12-22"}    | ${"days"}    | ${"the first ISO date"}
    ${"2026-12-22"}                | ${"+275760-09-14"} | ${"days"}    | ${"past the last date"}
    ${"2026-12-22"}                | ${"2027-12-22"}    | ${"hours"}   | ${"a time unit"}
    ${"2026-12-22"}                | ${"2027-12-22"}    | ${"quarter"} | ${"quarter"}
    ${"2024-02-30"}                | ${"2026-12-22"}    | ${"days"}    | ${"a first date that does not exist"}
    ${"2026-12-22"}                | ${"2024-02-30"}    | ${"days"}    | ${"a second date that does not exist"}
    ${"2024-01-07T00:00"}          | ${"2026-12-22"}    | ${"days"}    | ${"a date-time"}
    ${"2026-12-22[u-ca=buddhist]"} | ${"2026-12-22"}    | ${"days"}    | ${"an annotation"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInKhmerLunarCalendar(date1, date2, unit as never),
    ).toBe("");
  });

  it("returns '' for a null unit", () => {
    expect(
      diffDateAsDurationInKhmerLunarCalendar(
        "2026-12-22",
        "2027-12-22",
        null as never,
      ),
    ).toBe("");
  });

  it.each`
    unit
    ${"years"}
    ${"months"}
    ${"days"}
  `(
    "adds the diff in $unit back to date1 across 500 generated pairs",
    ({ unit }) => {
      const first = Temporal.PlainDate.from("1912-12-10");
      let seed = 1;
      // Park-Miller, so the pairs are the same on every run.
      const next = () => {
        seed = (seed * 48_271) % 2_147_483_647;
        return first.add({ days: seed % 150_000 }).toString();
      };
      let compared = 0;
      for (let i = 0; i < 500; i++) {
        const date1 = next();
        const date2 = next();
        const span = diffDateAsDurationInKhmerLunarCalendar(date1, date2, unit);
        const match = /^(-?)P(\d+)[YMD](?:(\d+)[MD])?(?:(\d+)D)?$/.exec(span);
        expect(match, `${date1} ${date2} ${span}`).not.toBeNull();
        const sign = match![1] === "-" ? -1 : 1;
        const units: Record<string, number> = {};
        for (const [, n, code] of span.matchAll(/(\d+)([YMD])/g)) {
          units[{ Y: "years", M: "months", D: "days" }[code as "Y"]] =
            sign * Number(n);
        }
        // Reject returns '' where a day or month would be clamped.
        const sum = addDateInKhmerLunarCalendar(date1, units, {
          overflow: "reject",
        });
        if (sum !== "") {
          expect(sum, `${date1} ${date2} ${span}`).toBe(date2);
          compared++;
        } else {
          // Only a day 30 or the leap month can clamp; any other '' is a failure.
          const { day, monthCode } = convertDateToKhmerLunarCalendar(date1)!;
          expect(day === 30 || monthCode === "M07L", `${date1} ${span}`).toBe(
            true,
          );
        }
      }
      expect(compared).toBeGreaterThan(400);
    },
  );

  it("returns '' for a date that is not a string, in either place", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInKhmerLunarCalendar(
          make() as string,
          "2026-12-22",
          "days",
        ),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInKhmerLunarCalendar(
          "2026-12-22",
          make() as string,
          "days",
        ),
        kind,
      ).toBe("");
    }
  });
});
