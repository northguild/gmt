import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInBanglaCalendar } from "./addDateInBanglaCalendar";

describe("addDateInBanglaCalendar", () => {
  it.each`
    iso             | units                                | rule      | expected           | bangla
    ${"2019-10-16"} | ${{ months: 1 }}                     | ${"2019"} | ${"2019-11-15"}    | ${"31 Ashwin -> 30 Kartik, clamped"}
    ${"2019-10-16"} | ${{ months: 1 }}                     | ${"1994"} | ${"2019-11-15"}    | ${"1 Kartik -> 1 Ogrohayon"}
    ${"2021-02-13"} | ${{ months: 1 }}                     | ${"2019"} | ${"2021-03-14"}    | ${"30 Magh -> 29 Falgun, clamped"}
    ${"2024-03-14"} | ${{ years: 1 }}                      | ${"2019"} | ${"2025-03-14"}    | ${"30 Falgun 1430 -> 29 Falgun 1431, clamped"}
    ${"2024-03-14"} | ${{ years: 4 }}                      | ${"2019"} | ${"2028-03-14"}    | ${"30 Falgun 1434"}
    ${"1996-03-14"} | ${{ years: 1 }}                      | ${"1994"} | ${"1997-03-14"}    | ${"31 Falgun 1402 -> 30 Falgun 1403, clamped"}
    ${"1996-03-14"} | ${{ years: 4 }}                      | ${"1994"} | ${"2000-03-14"}    | ${"31 Falgun 1406"}
    ${"1990-04-14"} | ${{ years: 1 }}                      | ${"1988"} | ${"1991-04-14"}    | ${"31 Choitro 1396 -> 30 Choitro 1397, clamped"}
    ${"1990-04-14"} | ${{ years: 4 }}                      | ${"1988"} | ${"1994-04-14"}    | ${"31 Choitro 1400"}
    ${"1990-04-14"} | ${{ months: 1 }}                     | ${"1988"} | ${"1990-05-15"}    | ${"31 Choitro 1396 -> 31 Boishakh 1397"}
    ${"2026-12-23"} | ${{ weeks: 1 }}                      | ${"2019"} | ${"2026-12-30"}    | ${"15 Poush"}
    ${"2024-04-13"} | ${{ days: 1 }}                       | ${"2019"} | ${"2024-04-14"}    | ${"30 Choitro 1430 -> 1 Boishakh 1431"}
    ${"2026-12-23"} | ${{ years: 1, months: 2, days: 17 }} | ${"2019"} | ${"2028-03-09"}    | ${"25 Falgun 1434"}
    ${"2024-02-29"} | ${{ years: 200000 }}                 | ${"2019"} | ${"+202024-02-29"} | ${"16 Falgun 201430"}
    ${"2024-02-29"} | ${{ months: 2000000 }}               | ${"2019"} | ${"+168690-11-01"} | ${"16 Kartik 168097"}
  `(
    "adds $units to $iso under rule '$rule' as $expected ($bangla)",
    ({ iso, units, rule, expected }) => {
      expect(addDateInBanglaCalendar(iso, units, rule)).toBe(expected);
    },
  );

  it.each`
    iso             | units            | rule
    ${"2019-10-16"} | ${{ months: 1 }} | ${"2019"}
    ${"2021-02-13"} | ${{ months: 1 }} | ${"2019"}
    ${"2024-03-14"} | ${{ years: 1 }}  | ${"2019"}
    ${"1996-03-14"} | ${{ years: 1 }}  | ${"1994"}
    ${"1990-04-14"} | ${{ years: 1 }}  | ${"1988"}
  `(
    "returns '' for $units on $iso under rule '$rule' with reject",
    ({ iso, units, rule }) => {
      expect(
        addDateInBanglaCalendar(iso, units, rule, { overflow: "reject" }),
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
        addDateInBanglaCalendar("2024-03-14", { years: 1 }, "2019", options),
      ).toBe("2025-03-14");
    }
  });

  it.each`
    options                                                       | label
    ${Object.assign(() => undefined, { overflow: "reject" })}     | ${"a function"}
    ${Object.assign(Object.create(null), { overflow: "reject" })} | ${"an object with no prototype"}
    ${Object.create({ overflow: "reject" })}                      | ${"an inherited member"}
  `("reads overflow reject from $label", ({ options }) => {
    expect(
      addDateInBanglaCalendar("2024-03-14", { years: 1 }, "2019", options),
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
      addDateInBanglaCalendar("2026-12-23", { days: 1 }, "2019", options),
    ).toBe("");
  });

  it("returns '' for options whose overflow getter throws", () => {
    const options = {
      get overflow(): never {
        throw new Error("read");
      },
    };
    expect(
      addDateInBanglaCalendar("2026-12-23", { days: 1 }, "2019", options),
    ).toBe("");
  });

  it.each`
    iso                | units                | rule      | label
    ${"+275760-09-13"} | ${{ days: 1 }}       | ${"2019"} | ${"past the last date"}
    ${"-271821-04-19"} | ${{ days: -1 }}      | ${"1988"} | ${"before the first date"}
    ${"2024-02-29"}    | ${{ years: 300000 }} | ${"1994"} | ${"far past the last date"}
  `("returns '' for $units on $iso ($label)", ({ iso, units, rule }) => {
    expect(addDateInBanglaCalendar(iso, units, rule)).toBe("");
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
    expect(addDateInBanglaCalendar(iso, units, "2019")).toBe("");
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
      addDateInBanglaCalendar("2026-12-23", { days: 1 }, rule as never),
    ).toBe("");
  });

  it("returns '' with options in the rule position or no rule", () => {
    const call = addDateInBanglaCalendar as (...args: unknown[]) => string;
    expect(call("2026-12-23", { days: 1 })).toBe("");
    expect(call("2026-12-23", { days: 1 }, { overflow: "reject" })).toBe("");
  });

  it("returns '' for overflow clip", () => {
    expect(
      addDateInBanglaCalendar("2026-12-23", { months: 1 }, "2019", {
        overflow: "clip" as never,
      }),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInBanglaCalendar(make() as string, { days: 1 }, "2019"),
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
    expect(addDateInBanglaCalendar("+275760-09-12", { days: 1 }, rule)).toBe(
      "+275760-09-13",
    );
    expect(addDateInBanglaCalendar("-271821-04-20", { days: -1 }, rule)).toBe(
      "-271821-04-19",
    );
    for (const unit of ["days", "weeks", "months", "years"]) {
      expect(
        addDateInBanglaCalendar("+275760-09-13", { [unit]: 1 }, rule),
        unit,
      ).toBe("");
      expect(
        addDateInBanglaCalendar("-271821-04-19", { [unit]: -1 }, rule),
        unit,
      ).toBe("");
    }
    for (const value of ["-271821-04-18", "+275760-09-14"]) {
      expect(addDateInBanglaCalendar(value, { days: 0 }, rule), value).toBe("");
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
      addDateInBanglaCalendar("2026-12-23", { days: 1 }, rule as never),
    ).toBe("");
    expect(calls).toBe(0);
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInBanglaCalendar("2026-12-23", { days: 1 }, make() as never),
        kind,
      ).toBe("");
    }
  });
});
