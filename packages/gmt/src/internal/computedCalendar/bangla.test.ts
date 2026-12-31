import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../test/nonStrings";
import { isoDateString, MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import { BANGLA_RULES, banglaCalendarOf } from "./bangla";

describe("banglaCalendarOf", () => {
  it.each`
    rule
    ${"1988"}
    ${"1994"}
    ${"2019"}
  `("names the calendar of rule '$rule'", ({ rule }) => {
    expect(banglaCalendarOf(rule)).toBe(
      BANGLA_RULES[rule as keyof typeof BANGLA_RULES],
    );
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
  `("is null for $label", ({ rule }) => {
    expect(banglaCalendarOf(rule)).toBeNull();
  });

  it("is null for every value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(banglaCalendarOf(make()), kind).toBeNull();
    }
  });

  it("keeps the rules in a frozen object with no prototype", () => {
    expect(Object.getPrototypeOf(BANGLA_RULES)).toBeNull();
    expect(Object.isFrozen(BANGLA_RULES)).toBe(true);
    expect(Object.keys(BANGLA_RULES).sort()).toEqual(["1988", "1994", "2019"]);
  });
});

describe("Bangla core", () => {
  it.each`
    rule      | epochDay
    ${"1988"} | ${MIN_EPOCH_DAY - 1}
    ${"1988"} | ${MAX_EPOCH_DAY + 1}
    ${"1988"} | ${Number.NaN}
    ${"1994"} | ${MIN_EPOCH_DAY - 1}
    ${"1994"} | ${MAX_EPOCH_DAY + 1}
    ${"1994"} | ${Number.NaN}
    ${"2019"} | ${MIN_EPOCH_DAY - 1}
    ${"2019"} | ${MAX_EPOCH_DAY + 1}
    ${"2019"} | ${Number.NaN}
  `(
    "fullFieldsAt($epochDay) under '$rule' throws RangeError",
    ({ rule, epochDay }) => {
      expect(() =>
        BANGLA_RULES[rule as keyof typeof BANGLA_RULES].fullFieldsAt(epochDay),
      ).toThrow(RangeError);
    },
  );

  it.each`
    year    | iso
    ${1395} | ${"1988-04-14"}
    ${1396} | ${"1989-04-14"}
    ${1397} | ${"1990-04-15"}
    ${1398} | ${"1991-04-15"}
    ${1399} | ${"1992-04-14"}
    ${1400} | ${"1993-04-14"}
    ${1401} | ${"1994-04-15"}
  `("starts $year on $iso under rule 1988", ({ year, iso }) => {
    expect(isoDateString(BANGLA_RULES["1988"].epochDayOf(year, 1, 1))).toBe(
      iso,
    );
  });

  // A year's length is the days from its 1 Boishakh to the next one.
  it.each`
    rule      | year    | days
    ${"1988"} | ${1396} | ${366}
    ${"1988"} | ${1506} | ${365}
    ${"1988"} | ${1508} | ${366}
    ${"1994"} | ${1402} | ${366}
    ${"1994"} | ${1406} | ${366}
    ${"1994"} | ${1506} | ${365}
    ${"2019"} | ${1406} | ${366}
    ${"2019"} | ${1430} | ${366}
    ${"2019"} | ${1506} | ${365}
  `("year $year has $days days under rule '$rule'", ({ rule, year, days }) => {
    const calendar = BANGLA_RULES[rule as keyof typeof BANGLA_RULES];
    const first = calendar.epochDayOf(year, 1, 1);
    let lengths = 0;
    for (let month = 1; month <= 12; month++) {
      lengths += calendar.daysInMonth(year, month);
    }
    expect(lengths).toBe(days);
    expect(calendar.epochDayOf(year + 1, 1, 1) - first).toBe(days);
    expect(calendar.fullFieldsAt(first)).toMatchObject({
      daysInYear: days,
      monthsInYear: 12,
      inLeapYear: days === 366,
    });
  });

  it.each`
    code
    ${"M13"}
    ${"M00"}
    ${"M05L"}
    ${"m01"}
    ${"M1"}
  `("ordinalOfMonthCode '$code' throws under both overflows", ({ code }) => {
    for (const overflow of ["constrain", "reject"] as const) {
      expect(() =>
        BANGLA_RULES["2019"].ordinalOfMonthCode(1430, code, overflow),
      ).toThrow(RangeError);
    }
  });

  it("maps M01 to 1 and M12 to 12", () => {
    const calendar = BANGLA_RULES["2019"];
    expect(calendar.ordinalOfMonthCode(1430, "M01", "reject")).toBe(1);
    expect(calendar.ordinalOfMonthCode(1430, "M12", "constrain")).toBe(12);
  });

  it("balances and counts twelve months a year", () => {
    const calendar = BANGLA_RULES["1994"];
    expect(calendar.balanceMonth(1430, 13)).toEqual({ year: 1431, month: 1 });
    expect(calendar.balanceMonth(1430, 0)).toEqual({ year: 1429, month: 12 });
    expect(calendar.monthsBetween(1429, 12, 1430, 1)).toBe(1);
  });
});
