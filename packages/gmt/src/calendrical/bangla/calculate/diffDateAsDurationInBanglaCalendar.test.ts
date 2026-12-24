import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { diffDateAsDurationInBanglaCalendar } from "./diffDateAsDurationInBanglaCalendar";

describe("diffDateAsDurationInBanglaCalendar", () => {
  it.each`
    date1              | date2              | unit        | rule      | expected
    ${"2019-10-16"}    | ${"2019-11-15"}    | ${"months"} | ${"2019"} | ${"P30D"}
    ${"2019-10-16"}    | ${"2019-11-15"}    | ${"months"} | ${"1994"} | ${"P1M"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"years"}  | ${"2019"} | ${"P7Y8M7D"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"years"}  | ${"1994"} | ${"P7Y8M8D"}
    ${"2024-03-14"}    | ${"2025-03-14"}    | ${"years"}  | ${"2019"} | ${"P11M29D"}
    ${"1996-03-14"}    | ${"1997-03-14"}    | ${"years"}  | ${"1994"} | ${"P11M30D"}
    ${"1996-03-14"}    | ${"2000-03-14"}    | ${"years"}  | ${"1994"} | ${"P4Y"}
    ${"1990-04-14"}    | ${"1994-04-14"}    | ${"years"}  | ${"1988"} | ${"P4Y"}
    ${"1990-04-14"}    | ${"1991-04-14"}    | ${"years"}  | ${"1988"} | ${"P11M30D"}
    ${"2025-03-14"}    | ${"2024-03-14"}    | ${"years"}  | ${"2019"} | ${"-P11M29D"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"days"}   | ${"1988"} | ${"P2810D"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"years"}  | ${"1988"} | ${"PT0S"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"days"}   | ${"1994"} | ${"P2810D"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"years"}  | ${"1994"} | ${"PT0S"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"days"}   | ${"2019"} | ${"P2810D"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"years"}  | ${"2019"} | ${"PT0S"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"weeks"}  | ${"1988"} | ${"P401W3D"}
    ${"2026-12-23"}    | ${"2019-04-14"}    | ${"weeks"}  | ${"1988"} | ${"-P401W3D"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"months"} | ${"1988"} | ${"PT0S"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"weeks"}  | ${"1988"} | ${"PT0S"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"days"}   | ${"1988"} | ${"PT0S"}
    ${"-271821-04-19"} | ${"+275760-09-13"} | ${"days"}   | ${"1988"} | ${"P200000001D"}
    ${"-271821-04-19"} | ${"+275760-09-13"} | ${"years"}  | ${"1988"} | ${"P547570Y1M28D"}
    ${"+275760-09-13"} | ${"-271821-04-19"} | ${"years"}  | ${"1988"} | ${"-P547570Y1M28D"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"weeks"}  | ${"1994"} | ${"P401W3D"}
    ${"2026-12-23"}    | ${"2019-04-14"}    | ${"weeks"}  | ${"1994"} | ${"-P401W3D"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"months"} | ${"1994"} | ${"PT0S"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"weeks"}  | ${"1994"} | ${"PT0S"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"days"}   | ${"1994"} | ${"PT0S"}
    ${"-271821-04-19"} | ${"+275760-09-13"} | ${"days"}   | ${"1994"} | ${"P200000001D"}
    ${"-271821-04-19"} | ${"+275760-09-13"} | ${"years"}  | ${"1994"} | ${"P547581Y4M23D"}
    ${"+275760-09-13"} | ${"-271821-04-19"} | ${"years"}  | ${"1994"} | ${"-P547581Y4M23D"}
    ${"2019-04-14"}    | ${"2026-12-23"}    | ${"weeks"}  | ${"2019"} | ${"P401W3D"}
    ${"2026-12-23"}    | ${"2019-04-14"}    | ${"weeks"}  | ${"2019"} | ${"-P401W3D"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"months"} | ${"2019"} | ${"PT0S"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"weeks"}  | ${"2019"} | ${"PT0S"}
    ${"2026-12-23"}    | ${"2026-12-23"}    | ${"days"}   | ${"2019"} | ${"PT0S"}
    ${"-271821-04-19"} | ${"+275760-09-13"} | ${"days"}   | ${"2019"} | ${"P200000001D"}
    ${"-271821-04-19"} | ${"+275760-09-13"} | ${"years"}  | ${"2019"} | ${"P547581Y4M23D"}
    ${"+275760-09-13"} | ${"-271821-04-19"} | ${"years"}  | ${"2019"} | ${"-P547581Y4M23D"}
  `(
    "counts $unit from $date1 to $date2 under rule '$rule' as $expected",
    ({ date1, date2, unit, rule, expected }) => {
      expect(diffDateAsDurationInBanglaCalendar(date1, date2, unit, rule)).toBe(
        expected,
      );
    },
  );

  it("reads a singular unit as its plural", () => {
    expect(
      diffDateAsDurationInBanglaCalendar(
        "2019-10-16",
        "2019-11-15",
        "month",
        "1994",
      ),
    ).toBe("P1M");
  });

  it.each`
    date1           | date2           | unit       | label
    ${"2024-02-30"} | ${"2026-12-23"} | ${"days"}  | ${"a bad first date"}
    ${"2026-12-23"} | ${"2024-02-30"} | ${"days"}  | ${"a bad second date"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"hours"} | ${"a time unit"}
    ${"2026-12-23"} | ${"2026-12-24"} | ${"eons"}  | ${"an unknown unit"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInBanglaCalendar(date1, date2, unit as never, "2019"),
    ).toBe("");
  });

  it.each`
    rule                  | label
    ${"1987"}             | ${'"1987"'}
    ${"1966"}             | ${'"1966"'}
    ${"2020"}             | ${'"2020"'}
    ${""}                 | ${'""'}
    ${" 2019"}            | ${'" 2019"'}
    ${"toString"}         | ${'"toString"'}
    ${"__proto__"}        | ${'"__proto__"'}
    ${2019}               | ${"2019"}
    ${null}               | ${"null"}
    ${undefined}          | ${"undefined"}
    ${new String("2019")} | ${'new String("2019")'}
  `("returns '' for rule $label", ({ rule }) => {
    expect(
      diffDateAsDurationInBanglaCalendar(
        "2026-12-23",
        "2026-12-24",
        "days",
        rule as never,
      ),
    ).toBe("");
  });

  it("returns '' with no rule", () => {
    const call = diffDateAsDurationInBanglaCalendar as (
      ...args: unknown[]
    ) => string;
    expect(call("2026-12-23", "2026-12-24", "days")).toBe("");
  });

  it("returns '' for a date that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInBanglaCalendar(
          make() as string,
          "2026-12-23",
          "days",
          "2019",
        ),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInBanglaCalendar(
          "2026-12-23",
          make() as string,
          "days",
          "2019",
        ),
        kind,
      ).toBe("");
    }
  });

  it.each`
    rule
    ${"1988"}
    ${"1994"}
    ${"2019"}
  `("returns '' for a date past a range end under rule '$rule'", ({ rule }) => {
    for (const value of ["-271821-04-18", "+275760-09-14"]) {
      expect(
        diffDateAsDurationInBanglaCalendar(value, "2026-12-23", "days", rule),
        value,
      ).toBe("");
      expect(
        diffDateAsDurationInBanglaCalendar("2026-12-23", value, "days", rule),
        value,
      ).toBe("");
    }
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
      diffDateAsDurationInBanglaCalendar(
        "2026-12-23",
        "2026-12-24",
        unit as never,
        "2019",
      ),
    ).toBe("");
  });

  it("returns '' for a rule that is not a string, without calling toString", () => {
    let calls = 0;
    const rule = {
      toString: () => {
        calls++;
        return "2019";
      },
    };
    expect(
      diffDateAsDurationInBanglaCalendar(
        "2026-12-23",
        "2026-12-24",
        "days",
        rule as never,
      ),
    ).toBe("");
    expect(calls).toBe(0);
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInBanglaCalendar(
          "2026-12-23",
          "2026-12-24",
          "days",
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });
});
