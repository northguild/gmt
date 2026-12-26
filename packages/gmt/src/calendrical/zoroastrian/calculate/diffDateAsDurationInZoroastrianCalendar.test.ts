import { describe, expect, it } from "vitest";
import { isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInZoroastrianCalendar } from "./addDateInZoroastrianCalendar";
import { diffDateAsDurationInZoroastrianCalendar } from "./diffDateAsDurationInZoroastrianCalendar";

/** Seeded ISO dates from 1900 to 2100 (a 31-bit linear congruential generator). */
function seededDates(seed: number, count: number): string[] {
  let state = seed;

  return Array.from({ length: count }, () => {
    state = (state * 48271) % 2147483647;
    const epochDay = (state % 73000) - 25567;

    return isoDateString(epochDay);
  });
}

describe("diffDateAsDurationInZoroastrianCalendar", () => {
  it.each`
    date1           | date2           | unit        | variant          | expected
    ${"2026-08-15"} | ${"2027-08-15"} | ${"years"}  | ${"shahenshahi"} | ${"P1Y"}
    ${"2026-08-15"} | ${"2027-08-15"} | ${"months"} | ${"shahenshahi"} | ${"P13M"}
    ${"2026-08-15"} | ${"2027-08-15"} | ${"weeks"}  | ${"shahenshahi"} | ${"P52W1D"}
    ${"2026-08-15"} | ${"2027-08-15"} | ${"days"}   | ${"shahenshahi"} | ${"P365D"}
    ${"2027-08-15"} | ${"2026-08-15"} | ${"years"}  | ${"shahenshahi"} | ${"-P1Y"}
    ${"2027-08-15"} | ${"2026-08-15"} | ${"months"} | ${"shahenshahi"} | ${"-P13M"}
    ${"2027-08-15"} | ${"2026-08-15"} | ${"weeks"}  | ${"shahenshahi"} | ${"-P52W1D"}
    ${"2027-08-15"} | ${"2026-08-15"} | ${"days"}   | ${"shahenshahi"} | ${"-P365D"}
    ${"2027-08-10"} | ${"2027-08-15"} | ${"years"}  | ${"shahenshahi"} | ${"P1M"}
    ${"2027-08-10"} | ${"2027-08-15"} | ${"months"} | ${"shahenshahi"} | ${"P1M"}
    ${"2027-08-10"} | ${"2027-08-15"} | ${"weeks"}  | ${"shahenshahi"} | ${"P5D"}
    ${"2027-08-10"} | ${"2027-08-15"} | ${"days"}   | ${"shahenshahi"} | ${"P5D"}
    ${"2027-08-09"} | ${"2027-08-15"} | ${"years"}  | ${"shahenshahi"} | ${"P1M1D"}
    ${"2027-08-09"} | ${"2027-08-15"} | ${"months"} | ${"shahenshahi"} | ${"P1M1D"}
    ${"2027-08-09"} | ${"2027-08-15"} | ${"weeks"}  | ${"shahenshahi"} | ${"P6D"}
    ${"2027-08-09"} | ${"2027-08-15"} | ${"days"}   | ${"shahenshahi"} | ${"P6D"}
    ${"2026-09-13"} | ${"2027-08-14"} | ${"years"}  | ${"shahenshahi"} | ${"P11M5D"}
    ${"2026-09-13"} | ${"2027-08-14"} | ${"months"} | ${"shahenshahi"} | ${"P11M5D"}
    ${"2026-09-13"} | ${"2027-08-14"} | ${"weeks"}  | ${"shahenshahi"} | ${"P47W6D"}
    ${"2026-09-13"} | ${"2027-08-14"} | ${"days"}   | ${"shahenshahi"} | ${"P335D"}
    ${"2026-09-13"} | ${"2027-08-15"} | ${"years"}  | ${"shahenshahi"} | ${"P12M1D"}
    ${"2026-09-13"} | ${"2027-08-15"} | ${"months"} | ${"shahenshahi"} | ${"P12M1D"}
    ${"2026-09-13"} | ${"2027-08-15"} | ${"weeks"}  | ${"shahenshahi"} | ${"P48W"}
    ${"2026-09-13"} | ${"2027-08-15"} | ${"days"}   | ${"shahenshahi"} | ${"P336D"}
    ${"2027-08-14"} | ${"2026-08-15"} | ${"years"}  | ${"shahenshahi"} | ${"-P12M4D"}
    ${"2027-08-14"} | ${"2026-08-15"} | ${"months"} | ${"shahenshahi"} | ${"-P12M4D"}
    ${"2027-08-14"} | ${"2026-08-15"} | ${"weeks"}  | ${"shahenshahi"} | ${"-P52W"}
    ${"2027-08-14"} | ${"2026-08-15"} | ${"days"}   | ${"shahenshahi"} | ${"-P364D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"years"}  | ${"shahenshahi"} | ${"P1Y2M"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"months"} | ${"shahenshahi"} | ${"P15M"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"weeks"}  | ${"shahenshahi"} | ${"P57W1D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"days"}   | ${"shahenshahi"} | ${"P400D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"years"}  | ${"kadmi"}       | ${"P1Y1M5D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"months"} | ${"kadmi"}       | ${"P14M5D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"weeks"}  | ${"kadmi"}       | ${"P57W1D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"days"}   | ${"kadmi"}       | ${"P400D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"years"}  | ${"fasli"}       | ${"P1Y1M5D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"months"} | ${"fasli"}       | ${"P14M5D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"weeks"}  | ${"fasli"}       | ${"P57W1D"}
    ${"2026-07-16"} | ${"2027-08-20"} | ${"days"}   | ${"fasli"}       | ${"P400D"}
    ${"2024-03-20"} | ${"2025-03-20"} | ${"years"}  | ${"fasli"}       | ${"P12M29D"}
    ${"2024-03-20"} | ${"2025-03-20"} | ${"months"} | ${"fasli"}       | ${"P12M29D"}
    ${"2024-03-20"} | ${"2025-03-20"} | ${"weeks"}  | ${"fasli"}       | ${"P52W1D"}
    ${"2024-03-20"} | ${"2025-03-20"} | ${"days"}   | ${"fasli"}       | ${"P365D"}
    ${"2025-03-20"} | ${"2024-03-20"} | ${"years"}  | ${"fasli"}       | ${"-P12M5D"}
    ${"2025-03-20"} | ${"2024-03-20"} | ${"months"} | ${"fasli"}       | ${"-P12M5D"}
    ${"2025-03-20"} | ${"2024-03-20"} | ${"weeks"}  | ${"fasli"}       | ${"-P52W1D"}
    ${"2025-03-20"} | ${"2024-03-20"} | ${"days"}   | ${"fasli"}       | ${"-P365D"}
    ${"2024-03-20"} | ${"2028-03-20"} | ${"years"}  | ${"fasli"}       | ${"P4Y"}
    ${"2024-03-20"} | ${"2028-03-20"} | ${"months"} | ${"fasli"}       | ${"P52M"}
    ${"2024-03-20"} | ${"2028-03-20"} | ${"weeks"}  | ${"fasli"}       | ${"P208W5D"}
    ${"2024-03-20"} | ${"2028-03-20"} | ${"days"}   | ${"fasli"}       | ${"P1461D"}
    ${"2026-03-21"} | ${"2027-03-20"} | ${"years"}  | ${"fasli"}       | ${"P12M4D"}
    ${"2026-03-21"} | ${"2027-03-20"} | ${"months"} | ${"fasli"}       | ${"P12M4D"}
    ${"2026-03-21"} | ${"2027-03-20"} | ${"weeks"}  | ${"fasli"}       | ${"P52W"}
    ${"2026-03-21"} | ${"2027-03-20"} | ${"days"}   | ${"fasli"}       | ${"P364D"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"years"}  | ${"shahenshahi"} | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"months"} | ${"shahenshahi"} | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"weeks"}  | ${"shahenshahi"} | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"days"}   | ${"shahenshahi"} | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"years"}  | ${"kadmi"}       | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"months"} | ${"kadmi"}       | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"weeks"}  | ${"kadmi"}       | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"days"}   | ${"kadmi"}       | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"years"}  | ${"fasli"}       | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"months"} | ${"fasli"}       | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"weeks"}  | ${"fasli"}       | ${"PT0S"}
    ${"2026-12-26"} | ${"2026-12-26"} | ${"days"}   | ${"fasli"}       | ${"PT0S"}
  `(
    "counts $unit from $date1 to $date2 in the '$variant' calendar as $expected",
    ({ date1, date2, unit, variant, expected }) => {
      expect(
        diffDateAsDurationInZoroastrianCalendar(date1, date2, unit, variant),
      ).toBe(expected);
    },
  );

  it.each`
    unit       | expected
    ${"year"}  | ${"P1Y1M5D"}
    ${"month"} | ${"P14M5D"}
    ${"week"}  | ${"P57W1D"}
    ${"day"}   | ${"P400D"}
  `("reads the singular unit '$unit' as its plural", ({ unit, expected }) => {
    expect(
      diffDateAsDurationInZoroastrianCalendar(
        "2026-07-16",
        "2027-08-20",
        unit,
        "kadmi",
      ),
    ).toBe(expected);
  });

  it.each`
    variant
    ${"shahenshahi"}
    ${"kadmi"}
    ${"fasli"}
  `(
    "gives a month count that addition applies to reach no later than the second date in the '$variant' calendar",
    ({ variant }) => {
      const dates = seededDates(132, 600);
      for (let i = 0; i < dates.length; i += 2) {
        const [from, to] = [dates[i], dates[i + 1]].sort();
        const duration = diffDateAsDurationInZoroastrianCalendar(
          from,
          to,
          "months",
          variant,
        );
        const [, months = "0", days = "0"] =
          /^P(?:T0S|(?:(\d+)M)?(?:(\d+)D)?)$/.exec(duration) ?? [];
        const reached = addDateInZoroastrianCalendar(
          from,
          { months: Number(months) },
          variant,
        );
        expect(
          addDateInZoroastrianCalendar(
            reached,
            { days: Number(days) },
            variant,
          ),
          `${from} ${duration}`,
        ).toBe(to);
      }
    },
  );

  it.each`
    date1           | date2           | unit       | label
    ${"2024-02-30"} | ${"2026-12-18"} | ${"days"}  | ${"a bad first date"}
    ${"2026-12-18"} | ${"2024-02-30"} | ${"days"}  | ${"a bad second date"}
    ${"2026-12-18"} | ${"2026-12-19"} | ${"hours"} | ${"a time unit"}
    ${"2026-12-18"} | ${"2026-12-19"} | ${"eons"}  | ${"an unknown unit"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInZoroastrianCalendar(
        date1,
        date2,
        unit as never,
        "fasli",
      ),
    ).toBe("");
  });

  it.each`
    unit                  | label
    ${new String("days")} | ${"a String object"}
    ${["days"]}           | ${"an array"}
    ${{ unit: "days" }}   | ${"an object"}
    ${null}               | ${"null"}
    ${undefined}          | ${"undefined"}
  `("returns '' for a unit that is $label", ({ unit }) => {
    expect(
      diffDateAsDurationInZoroastrianCalendar(
        "2026-12-18",
        "2026-12-19",
        unit as never,
        "fasli",
      ),
    ).toBe("");
  });

  it.each`
    variant                | label
    ${""}                  | ${'""'}
    ${"parsi"}             | ${'"parsi"'}
    ${" fasli"}            | ${'" fasli"'}
    ${"Fasli"}             | ${'"Fasli"'}
    ${"toString"}          | ${'"toString"'}
    ${"__proto__"}         | ${'"__proto__"'}
    ${1}                   | ${"1"}
    ${null}                | ${"null"}
    ${undefined}           | ${"undefined"}
    ${new String("fasli")} | ${'new String("fasli")'}
  `("returns '' for variant $label", ({ variant }) => {
    expect(
      diffDateAsDurationInZoroastrianCalendar(
        "2026-12-18",
        "2026-12-19",
        "days",
        variant as never,
      ),
    ).toBe("");
  });

  it("returns '' with no variant", () => {
    const call = diffDateAsDurationInZoroastrianCalendar as (
      ...args: unknown[]
    ) => string;
    expect(call("2026-12-18", "2026-12-19", "days")).toBe("");
  });

  it("returns '' for a variant that is not a string, without calling toString", () => {
    let calls = 0;
    const variant = {
      toString: () => {
        calls++;
        return "fasli";
      },
    };
    expect(
      diffDateAsDurationInZoroastrianCalendar(
        "2026-12-18",
        "2026-12-19",
        "days",
        variant as never,
      ),
    ).toBe("");
    expect(calls).toBe(0);
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInZoroastrianCalendar(
          "2026-12-18",
          "2026-12-19",
          "days",
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for a date that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInZoroastrianCalendar(
          make() as string,
          "2026-12-18",
          "days",
          "fasli",
        ),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInZoroastrianCalendar(
          "2026-12-18",
          make() as string,
          "days",
          "fasli",
        ),
        kind,
      ).toBe("");
    }
  });

  it.each`
    variant
    ${"shahenshahi"}
    ${"kadmi"}
    ${"fasli"}
  `(
    "returns '' for a date past a range end in the '$variant' calendar",
    ({ variant }) => {
      for (const value of ["-271821-04-18", "+275760-09-14"]) {
        expect(
          diffDateAsDurationInZoroastrianCalendar(
            value,
            "2026-12-18",
            "days",
            variant,
          ),
          value,
        ).toBe("");
        expect(
          diffDateAsDurationInZoroastrianCalendar(
            "2026-12-18",
            value,
            "days",
            variant,
          ),
          value,
        ).toBe("");
      }
    },
  );
});
