import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToHinduSolarCalendar } from "./convertDateToHinduSolarCalendar";

const RULES = ["bengali", "malayalam", "odia", "tamil"] as const;

describe("convertDateToHinduSolarCalendar", () => {
  it.each`
    iso             | rule           | year    | month | day   | dayOfYear | daysInMonth | daysInYear
    ${"1983-04-15"} | ${"bengali"}   | ${1390} | ${1}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"1983-08-17"} | ${"malayalam"} | ${1159} | ${1}  | ${1}  | ${1}      | ${31}       | ${366}
    ${"1983-04-14"} | ${"odia"}      | ${5084} | ${1}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"1983-04-14"} | ${"tamil"}     | ${5084} | ${1}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"2026-12-24"} | ${"bengali"}   | ${1433} | ${9}  | ${8}  | ${254}    | ${29}       | ${365}
    ${"2026-12-24"} | ${"malayalam"} | ${1202} | ${5}  | ${9}  | ${130}    | ${30}       | ${366}
    ${"2026-12-24"} | ${"odia"}      | ${5127} | ${9}  | ${9}  | ${255}    | ${29}       | ${365}
    ${"2026-12-24"} | ${"tamil"}     | ${5127} | ${9}  | ${9}  | ${255}    | ${30}       | ${365}
    ${"2026-04-14"} | ${"bengali"}   | ${1432} | ${12} | ${30} | ${365}    | ${30}       | ${365}
    ${"2026-04-14"} | ${"malayalam"} | ${1201} | ${9}  | ${1}  | ${241}    | ${31}       | ${365}
    ${"2026-04-14"} | ${"tamil"}     | ${5127} | ${1}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"2024-04-14"} | ${"odia"}      | ${5125} | ${1}  | ${2}  | ${2}      | ${31}       | ${365}
    ${"2026-08-17"} | ${"bengali"}   | ${1433} | ${4}  | ${32} | ${125}    | ${32}       | ${365}
    ${"2026-08-17"} | ${"malayalam"} | ${1202} | ${1}  | ${1}  | ${1}      | ${31}       | ${366}
    ${"2021-05-16"} | ${"bengali"}   | ${1428} | ${2}  | ${1}  | ${32}     | ${31}       | ${365}
  `(
    "reads $iso under rule '$rule' as $year-$month-$day",
    ({ iso, rule, year, month, day, dayOfYear, daysInMonth, daysInYear }) => {
      expect(convertDateToHinduSolarCalendar(iso, rule)).toEqual({
        year,
        month,
        monthCode: `M${String(month).padStart(2, "0")}`,
        day,
        dayOfYear,
        daysInMonth,
        daysInYear,
        monthsInYear: 12,
        inLeapYear: daysInYear === 366,
      });
    },
  );

  it.each`
    iso             | rule
    ${"1983-04-14"} | ${"bengali"}
    ${"2123-04-17"} | ${"bengali"}
    ${"1983-08-16"} | ${"malayalam"}
    ${"2123-08-19"} | ${"malayalam"}
    ${"1983-04-13"} | ${"odia"}
    ${"2123-04-16"} | ${"odia"}
    ${"1983-04-13"} | ${"tamil"}
    ${"2123-04-16"} | ${"tamil"}
  `("returns null for $iso, outside rule '$rule'", ({ iso, rule }) => {
    expect(convertDateToHinduSolarCalendar(iso, rule)).toBeNull();
  });

  it.each`
    value
    ${"2026-02-30"}
    ${"2026-1-07"}
    ${"2026-01-07[u-ca=gregory]"}
    ${"2026-01-07[UTC]"}
    ${"2026-01-07T00:00"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    for (const rule of RULES) {
      expect(convertDateToHinduSolarCalendar(value, rule), rule).toBeNull();
    }
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToHinduSolarCalendar(make() as never, "tamil"),
        kind,
      ).toBeNull();
    }
  });

  it.each`
    rule           | label
    ${"bangla"}    | ${'"bangla"'}
    ${"Tamil"}     | ${'"Tamil"'}
    ${""}          | ${'""'}
    ${"toString"}  | ${'"toString"'}
    ${"__proto__"} | ${'"__proto__"'}
    ${null}        | ${"null"}
    ${undefined}   | ${"undefined"}
  `("returns null for rule $label", ({ rule }) => {
    expect(
      convertDateToHinduSolarCalendar("2026-12-24", rule as never),
    ).toBeNull();
  });

  it("returns null with no rule and with a rule that is not a string", () => {
    const read = convertDateToHinduSolarCalendar as (value: string) => unknown;
    expect(read("2026-12-24")).toBeNull();
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToHinduSolarCalendar("2026-12-24", make() as never),
        kind,
      ).toBeNull();
    }
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToHinduSolarCalendar("2026-12-24", "tamil")).not.toBe(
      convertDateToHinduSolarCalendar("2026-12-24", "tamil"),
    );
  });
});
