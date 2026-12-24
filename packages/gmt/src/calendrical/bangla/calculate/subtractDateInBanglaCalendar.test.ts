import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInBanglaCalendar } from "./subtractDateInBanglaCalendar";

describe("subtractDateInBanglaCalendar", () => {
  it.each`
    iso             | units            | rule      | expected        | bangla
    ${"2024-03-14"} | ${{ months: 1 }} | ${"2019"} | ${"2024-02-13"} | ${"30 Magh 1430"}
    ${"2024-03-14"} | ${{ years: 1 }}  | ${"2019"} | ${"2023-03-14"} | ${"29 Falgun 1429, clamped"}
    ${"2026-12-23"} | ${{ weeks: 1 }}  | ${"2019"} | ${"2026-12-16"} | ${"1 Poush"}
    ${"2019-10-17"} | ${{ months: 1 }} | ${"2019"} | ${"2019-09-16"} | ${"1 Kartik -> 1 Ashwin"}
    ${"2019-11-15"} | ${{ months: 1 }} | ${"2019"} | ${"2019-10-15"} | ${"30 Kartik -> 30 Ashwin"}
    ${"1990-04-14"} | ${{ years: 1 }}  | ${"1988"} | ${"1989-04-13"} | ${"30 Choitro 1395, clamped"}
    ${"1996-03-14"} | ${{ years: 4 }}  | ${"1994"} | ${"1992-03-14"} | ${"31 Falgun 1398"}
  `(
    "subtracts $units from $iso under rule '$rule' as $expected ($bangla)",
    ({ iso, units, rule, expected }) => {
      expect(subtractDateInBanglaCalendar(iso, units, rule)).toBe(expected);
    },
  );

  it.each`
    iso             | units           | rule
    ${"2024-03-14"} | ${{ years: 1 }} | ${"2019"}
    ${"1990-04-14"} | ${{ years: 1 }} | ${"1988"}
  `(
    "returns '' for $units on $iso under rule '$rule' with reject",
    ({ iso, units, rule }) => {
      expect(
        subtractDateInBanglaCalendar(iso, units, rule, { overflow: "reject" }),
      ).toBe("");
    },
  );

  it("treats an omitted, empty and explicit constrain option alike", () => {
    for (const options of [
      undefined,
      {},
      { overflow: "constrain" as const },
      Object.assign(() => undefined, { overflow: "constrain" as const }),
    ]) {
      expect(
        subtractDateInBanglaCalendar(
          "2024-03-14",
          { years: 1 },
          "2019",
          options,
        ),
      ).toBe("2023-03-14");
    }
  });

  it.each`
    options                                                       | label
    ${Object.assign(() => undefined, { overflow: "reject" })}     | ${"a function"}
    ${Object.assign(Object.create(null), { overflow: "reject" })} | ${"an object with no prototype"}
    ${Object.create({ overflow: "reject" })}                      | ${"an inherited member"}
  `("reads overflow reject from $label", ({ options }) => {
    expect(
      subtractDateInBanglaCalendar("2024-03-14", { years: 1 }, "2019", options),
    ).toBe("");
  });

  it.each`
    options                                  | label
    ${null}                                  | ${"null"}
    ${"reject"}                              | ${"a string"}
    ${1}                                     | ${"a number"}
    ${{ overflow: null }}                    | ${"a null overflow"}
    ${{ overflow: new String("constrain") }} | ${"a String object overflow"}
  `("returns '' for options that are $label", ({ options }) => {
    expect(
      subtractDateInBanglaCalendar("2026-12-23", { days: 1 }, "2019", options),
    ).toBe("");
  });

  it("returns '' for options whose overflow getter throws", () => {
    const options = {
      get overflow(): never {
        throw new Error("read");
      },
    };
    expect(
      subtractDateInBanglaCalendar("2026-12-23", { days: 1 }, "2019", options),
    ).toBe("");
  });

  it.each`
    iso                | units                | rule      | label
    ${"-271821-04-19"} | ${{ days: 1 }}       | ${"2019"} | ${"before the first date"}
    ${"+275760-09-13"} | ${{ days: -1 }}      | ${"1988"} | ${"past the last date"}
    ${"2024-02-29"}    | ${{ years: 300000 }} | ${"1994"} | ${"far before the first date"}
  `("returns '' for $units on $iso ($label)", ({ iso, units, rule }) => {
    expect(subtractDateInBanglaCalendar(iso, units, rule)).toBe("");
  });

  it.each`
    iso                           | units                     | label
    ${"2026-12-23"}               | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-23"}               | ${{}}                     | ${"no amounts"}
    ${"2026-12-23"}               | ${{ hours: 1 }}           | ${"a time key"}
    ${"2026-12-23"}               | ${{ month: 1 }}           | ${"a singular key"}
    ${"2026-12-23"}               | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2024-02-30"}               | ${{ days: 1 }}            | ${"a date that does not exist"}
    ${"2024-01-07[u-ca=gregory]"} | ${{ days: 1 }}            | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInBanglaCalendar(iso, units, "2019")).toBe("");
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
      subtractDateInBanglaCalendar("2026-12-23", { days: 1 }, rule as never),
    ).toBe("");
  });

  it("returns '' with options in the rule position or no rule", () => {
    const call = subtractDateInBanglaCalendar as (...args: unknown[]) => string;
    expect(call("2026-12-23", { days: 1 })).toBe("");
    expect(call("2026-12-23", { days: 1 }, { overflow: "reject" })).toBe("");
  });

  it("returns '' for overflow clip", () => {
    expect(
      subtractDateInBanglaCalendar("2026-12-23", { months: 1 }, "2019", {
        overflow: "clip" as never,
      }),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInBanglaCalendar(make() as string, { days: 1 }, "2019"),
        kind,
      ).toBe("");
    }
  });

  it.each`
    rule
    ${"1988"}
    ${"1994"}
    ${"2019"}
  `("reaches both range ends and no further under rule '$rule'", ({ rule }) => {
    expect(
      subtractDateInBanglaCalendar("+275760-09-12", { days: -1 }, rule),
    ).toBe("+275760-09-13");
    expect(
      subtractDateInBanglaCalendar("-271821-04-20", { days: 1 }, rule),
    ).toBe("-271821-04-19");
    for (const unit of ["days", "weeks", "months", "years"]) {
      expect(
        subtractDateInBanglaCalendar("+275760-09-13", { [unit]: -1 }, rule),
        unit,
      ).toBe("");
      expect(
        subtractDateInBanglaCalendar("-271821-04-19", { [unit]: 1 }, rule),
        unit,
      ).toBe("");
    }
    for (const value of ["-271821-04-18", "+275760-09-14"]) {
      expect(
        subtractDateInBanglaCalendar(value, { days: 0 }, rule),
        value,
      ).toBe("");
    }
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
      subtractDateInBanglaCalendar("2026-12-23", { days: 1 }, rule as never),
    ).toBe("");
    expect(calls).toBe(0);
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInBanglaCalendar(
          "2026-12-23",
          { days: 1 },
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });
});
