import { describe, expect, it } from "vitest";
import {
  epochDayOf,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { isoOfString } from "../lunisolar/testHelpers";
import { computedDateAdd, computedDateUntil } from "./arithmetic";
import { meanPosition } from "./kalacakra";
import { lunarDayKey } from "./lunarDay";
import { MONGOLIAN_CALENDAR, MONGOLIAN_FIRST_EPOCH_DAY } from "./mongolian";
import {
  PHUGPA,
  TIBETAN_CALENDAR,
  TIBETAN_FIRST_EPOCH_DAY,
  tibetanFieldsAt,
} from "./tibetan";

const CALENDARS = { Tibetan: TIBETAN_CALENDAR, Mongolian: MONGOLIAN_CALENDAR };
type Name = keyof typeof CALENDARS;

const ZERO = { years: 0, months: 0, weeks: 0, days: 0 };

const epochOf = (iso: string): number => {
  const { year, month, day } = isoOfString(iso);
  return epochDayOf(year, month, day);
};

/** The first civil day of (year, ordinal month): printed 1, or 2 when 1 is skipped. */
const monthStart = (name: Name, year: number, month: number): number => {
  const calendar = CALENDARS[name];
  const key = calendar.regulateDay(year, month, 2, "constrain");
  return calendar.epochDayOf(year, month, key);
};

/** The printed day numbers of the month that starts on `start`. */
const printedDays = (name: Name, start: number): number[] => {
  const calendar = CALENDARS[name];
  const { daysInMonth } = calendar.fullFieldsAt(start);
  return Array.from(
    { length: daysInMonth },
    (_, i) => calendar.fullFieldsAt(start + i).day,
  );
};

/** "5,-19": 5 is printed twice and 19 is skipped, as Janson §A.13 lists them. */
const irregularDays = (days: number[]): string =>
  Array.from({ length: 30 }, (_, i) => i + 1)
    .flatMap((d) => {
      const count = days.filter((day) => day === d).length;
      return count === 1 ? [] : [count === 0 ? `-${d}` : `${d}`];
    })
    .join(",");

// Janson, Tibetan calendar mathematics §A.13: days repeated and skipped in 2012.
describe("days repeated and skipped in 2012", () => {
  it.each`
    name           | month | irregular
    ${"Tibetan"}   | ${1}  | ${"5,-19"}
    ${"Tibetan"}   | ${2}  | ${"9,-12,-25,27"}
    ${"Tibetan"}   | ${3}  | ${"-17"}
    ${"Tibetan"}   | ${4}  | ${"3,-10"}
    ${"Tibetan"}   | ${5}  | ${"-13,29"}
    ${"Tibetan"}   | ${6}  | ${"-6"}
    ${"Tibetan"}   | ${7}  | ${"-9,25"}
    ${"Tibetan"}   | ${8}  | ${"-1"}
    ${"Tibetan"}   | ${9}  | ${"-5,20,-29"}
    ${"Tibetan"}   | ${10} | ${""}
    ${"Tibetan"}   | ${11} | ${"-3,13,-27"}
    ${"Tibetan"}   | ${12} | ${"17,-21"}
    ${"Mongolian"} | ${1}  | ${"4,-20"}
    ${"Mongolian"} | ${2}  | ${"8,-13"}
    ${"Mongolian"} | ${3}  | ${"-17"}
    ${"Mongolian"} | ${4}  | ${"2,-11"}
    ${"Mongolian"} | ${5}  | ${"-14,28"}
    ${"Mongolian"} | ${6}  | ${"-6"}
    ${"Mongolian"} | ${7}  | ${"-9,25"}
    ${"Mongolian"} | ${8}  | ${"-2"}
    ${"Mongolian"} | ${9}  | ${"-6,20,-29"}
    ${"Mongolian"} | ${10} | ${""}
    ${"Mongolian"} | ${11} | ${"-4,12,-28"}
    ${"Mongolian"} | ${12} | ${"15,-22"}
  `("$name month $month: '$irregular'", ({ name, month, irregular }) => {
    expect(
      irregularDays(printedDays(name, monthStart(name, 2012, month))),
    ).toBe(irregular);
  });
});

/*
 * The day a lunar month starts does not depend on which text's epoch it is counted from. Henning,
 * Tibetan Calendar Epochs, gives these for the Phugpa texts of 1681 and 1687.
 */
describe("Phugpa epochs of the older texts", () => {
  it.each`
    text    | n        | julianDay  | parts    | moonIndex | sunIndex
    ${1927} | ${0}     | ${2424972} | ${10914} | ${1741}   | ${3288}
    ${1687} | ${-2968} | ${2337326} | ${2066}  | ${2301}   | ${3528}
    ${1681} | ${-3042} | ${2335140} | ${10398} | ${1219}   | ${3612}
  `(
    "the epoch of $text is lunar month $n",
    ({ n, julianDay, parts, moonIndex, sunIndex }) => {
      expect(meanPosition(PHUGPA, n, 0)).toEqual({
        julianDay,
        parts,
        moonIndex,
        sunIndex,
      });
    },
  );
});

describe("cycle and royal year", () => {
  // Janson §4: cycle 1 began in 1027, so 1927 opens cycle 16 and 2007 is year 21 of cycle 17.
  it.each`
    year    | rabjung | yearInRabjung | royalYear
    ${1447} | ${8}    | ${1}          | ${1574}
    ${1926} | ${15}   | ${60}         | ${2053}
    ${1927} | ${16}   | ${1}          | ${2054}
    ${2007} | ${17}   | ${21}         | ${2134}
  `(
    "$year is year $yearInRabjung of cycle $rabjung and royal year $royalYear",
    ({ year, rabjung, yearInRabjung, royalYear }) => {
      expect(tibetanFieldsAt(monthStart("Tibetan", year, 1))).toMatchObject({
        year,
        rabjung,
        yearInRabjung,
        royalYear,
      });
    },
  );
});

describe("every day of a 65-year cycle", () => {
  // Janson §5: 804 months in 65 years, 24 of them leap months.
  it.each`
    name           | firstYear
    ${"Tibetan"}   | ${1960}
    ${"Mongolian"} | ${1980}
  `(
    "$name from $firstYear: 804 months, 24 leap, every day reads back",
    ({ name, firstYear }: { name: Name; firstYear: number }) => {
      const calendar = CALENDARS[name];
      const start = monthStart(name, firstYear, 1);
      const end = monthStart(name, firstYear + 65, 1);
      const problems: string[] = [];
      let months = 0;
      let leapMonths = 0;
      let previous = calendar.fieldsAt(start - 1);
      let monthLength = calendar.daysInMonth(previous.year, previous.month);
      let daysSeen = monthLength;
      for (let epochDay = start; epochDay < end; epochDay++) {
        const fields = calendar.fieldsAt(epochDay);
        const { year, month, monthCode, day } = fields;
        const check = (ok: boolean, what: string): void => {
          if (!ok) problems.push(`${isoDateString(epochDay)} ${what}`);
        };
        if (year === previous.year && month === previous.month) {
          daysSeen++;
          check(day > previous.day, "keys rise within a month");
        } else {
          check(daysSeen === monthLength, "the last month was whole");
          check(monthLength === 29 || monthLength === 30, "month length");
          check(
            year === previous.year
              ? month === previous.month + 1
              : year === previous.year + 1 && month === 1,
            "the next month",
          );
          check(
            year !== previous.year ||
              calendar.monthCodeKey(monthCode) >
                calendar.monthCodeKey(previous.monthCode),
            "month codes rise within a year",
          );
          months++;
          leapMonths += monthCode.endsWith("L") ? 1 : 0;
          daysSeen = 1;
          monthLength = calendar.daysInMonth(year, month);
          check(
            calendar.ordinalOfMonthCode(year, monthCode, "reject") === month,
            "the code reads back",
          );
        }
        check(
          calendar.regulateDay(year, month, day, "reject") === day &&
            calendar.epochDayOf(year, month, day) === epochDay,
          "the day reads back",
        );
        previous = fields;
      }
      expect(problems).toEqual([]);
      expect({ months, leapMonths }).toEqual({ months: 804, leapMonths: 24 });
    },
  );
});

describe("year lengths", () => {
  it.each`
    name           | firstYear
    ${"Tibetan"}   | ${1447}
    ${"Mongolian"} | ${1747}
  `(
    "$name years from $firstYear to 2100 have 354, 355, 383, 384 or 385 days",
    ({ name, firstYear }: { name: Name; firstYear: number }) => {
      const lengths = new Set<number>();
      for (let year = firstYear; year <= 2100; year++) {
        const start = monthStart(name, year, 1);
        const { daysInYear } = CALENDARS[name].fullFieldsAt(start);
        expect(daysInYear).toBe(monthStart(name, year + 1, 1) - start);
        lengths.add(daysInYear);
      }
      expect([354, 355, 383, 384, 385]).toEqual(
        expect.arrayContaining([...lengths]),
      );
    },
  );
});

describe("month codes in date order", () => {
  it.each`
    name           | firstYear | newYearsInLeapMonth
    ${"Tibetan"}   | ${1899}   | ${[1935, 1954, 2000, 2019, 2065, 2084]}
    ${"Mongolian"} | ${1900}   | ${[1922, 1941, 1987, 2006, 2052, 2071]}
  `(
    "$name $firstYear to 2110 codes ascend in every year, with M00L opening $newYearsInLeapMonth",
    ({
      name,
      firstYear,
      newYearsInLeapMonth,
    }: {
      name: Name;
      firstYear: number;
      newYearsInLeapMonth: number[];
    }) => {
      const calendar = CALENDARS[name];
      const problems: string[] = [];
      const opening: number[] = [];
      let leapMonths = 0;
      // Tibetan 1899 ends in civil 1900, and its leap month M10L holds 1900-01-01.
      for (let year = firstYear; year <= 2110; year++) {
        const { monthsInYear } = calendar.fullFieldsAt(
          monthStart(name, year, 1),
        );
        let previous = -1;
        for (let month = 1; month <= monthsInYear; month++) {
          const { monthCode } = calendar.fieldsAt(
            monthStart(name, year, month),
          );
          const key = calendar.monthCodeKey(monthCode);
          if (key <= previous) problems.push(`${year} ${monthCode}`);
          previous = key;
          leapMonths += monthCode.endsWith("L") ? 1 : 0;
          if (monthCode === "M00L") opening.push(year);
        }
      }
      expect(problems).toEqual([]);
      expect({ leapMonths, opening }).toEqual({
        leapMonths: 78,
        opening: newYearsInLeapMonth,
      });
    },
  );
});

describe("month codes", () => {
  // Janson §A.13, leap months.
  it.each`
    name           | year    | monthCode | overflow       | expected
    ${"Tibetan"}   | ${2024} | ${"M05"}  | ${"reject"}    | ${5}
    ${"Tibetan"}   | ${2024} | ${"M05L"} | ${"reject"}    | ${6}
    ${"Tibetan"}   | ${2024} | ${"M06"}  | ${"reject"}    | ${7}
    ${"Tibetan"}   | ${2024} | ${"M12"}  | ${"reject"}    | ${13}
    ${"Tibetan"}   | ${2025} | ${"M05L"} | ${"constrain"} | ${6}
    ${"Tibetan"}   | ${2024} | ${"M06L"} | ${"constrain"} | ${8}
    ${"Tibetan"}   | ${2000} | ${"M00L"} | ${"reject"}    | ${1}
    ${"Mongolian"} | ${2024} | ${"M11L"} | ${"reject"}    | ${12}
    ${"Mongolian"} | ${2006} | ${"M00L"} | ${"reject"}    | ${1}
  `(
    "$name $year $monthCode under $overflow is month $expected",
    ({ name, year, monthCode, overflow, expected }) => {
      expect(
        CALENDARS[name as Name].ordinalOfMonthCode(year, monthCode, overflow),
      ).toBe(expected);
    },
  );

  it.each`
    monthCode | overflow
    ${"M05L"} | ${"reject"}
    ${"M13"}  | ${"constrain"}
    ${"M12L"} | ${"constrain"}
    ${"M13L"} | ${"constrain"}
    ${"M00"}  | ${"constrain"}
    ${"m01"}  | ${"constrain"}
    ${""}     | ${"constrain"}
  `(
    "Tibetan 2025 '$monthCode' under $overflow throws RangeError",
    ({ monthCode, overflow }) => {
      expect(() =>
        TIBETAN_CALENDAR.ordinalOfMonthCode(2025, monthCode, overflow),
      ).toThrow(RangeError);
    },
  );

  it("a leap month sorts after the month of its number and before the next", () => {
    const codes = ["M05", "M05L", "M06", "M06L", "M07"];
    expect(codes.map(TIBETAN_CALENDAR.monthCodeKey)).toEqual([
      10, 11, 12, 13, 14,
    ]);
  });

  it("a text that is not a month code has no sort key", () => {
    expect(() => TIBETAN_CALENDAR.monthCodeKey("June")).toThrow(RangeError);
  });
});

describe("months across years", () => {
  // Tibetan 2024 has 13 months, 2023 and 2025 have 12.
  it.each`
    year    | month  | expected
    ${2024} | ${13}  | ${[2024, 13]}
    ${2024} | ${14}  | ${[2025, 1]}
    ${2025} | ${0}   | ${[2024, 13]}
    ${2025} | ${-13} | ${[2023, 12]}
    ${1960} | ${805} | ${[2025, 1]}
  `(
    "Tibetan $year month $month balances to $expected",
    ({ year, month, expected }) => {
      const balanced = TIBETAN_CALENDAR.balanceMonth(year, month);
      expect([balanced.year, balanced.month]).toEqual(expected);
      expect(
        TIBETAN_CALENDAR.monthsBetween(year, 1, expected[0], expected[1]),
      ).toBe(month - 1);
    },
  );
});

/*
 * Tibetan 2025 M09 prints 1-19, 21-30, 30: 20 is skipped and 30 is repeated (FPMT calendar).
 * Tibetan 1977 M01 starts 2, 2 (1 skipped). Mongolian 2025 M01 starts at 2.
 */
describe("regulateDay", () => {
  it.each`
    name           | year    | month | day   | second   | moved
    ${"Tibetan"}   | ${2025} | ${9}  | ${20} | ${false} | ${[19, false]}
    ${"Tibetan"}   | ${2025} | ${9}  | ${20} | ${true}  | ${[19, false]}
    ${"Tibetan"}   | ${2025} | ${9}  | ${19} | ${true}  | ${[19, false]}
    ${"Tibetan"}   | ${2025} | ${10} | ${30} | ${true}  | ${[30, false]}
    ${"Tibetan"}   | ${2024} | ${13} | ${30} | ${false} | ${[29, false]}
    ${"Tibetan"}   | ${1977} | ${1}  | ${1}  | ${false} | ${[2, false]}
    ${"Tibetan"}   | ${1977} | ${1}  | ${1}  | ${true}  | ${[2, false]}
    ${"Mongolian"} | ${2025} | ${1}  | ${1}  | ${false} | ${[2, false]}
    ${"Tibetan"}   | ${2025} | ${9}  | ${31} | ${false} | ${[30, true]}
    ${"Tibetan"}   | ${2025} | ${9}  | ${0}  | ${false} | ${[1, false]}
  `(
    "$name $year month $month has no day $day (second: $second): it moves to $moved, or throws",
    ({ name, year, month, day, second, moved }) => {
      const calendar = CALENDARS[name as Name];
      const key = lunarDayKey(day, second);
      expect(calendar.regulateDay(year, month, key, "constrain")).toBe(
        lunarDayKey(moved[0], moved[1]),
      );
      expect(() => calendar.regulateDay(year, month, key, "reject")).toThrow(
        RangeError,
      );
    },
  );

  it.each`
    year    | month | day   | second   | iso
    ${2025} | ${9}  | ${19} | ${false} | ${"2025-11-09"}
    ${2025} | ${9}  | ${21} | ${false} | ${"2025-11-10"}
    ${2025} | ${9}  | ${30} | ${false} | ${"2025-11-19"}
    ${2025} | ${9}  | ${30} | ${true}  | ${"2025-11-20"}
    ${1977} | ${1}  | ${2}  | ${true}  | ${"1977-02-20"}
  `(
    "Tibetan $year month $month keeps day $day (second: $second), $iso",
    ({ year, month, day, second, iso }) => {
      const key = lunarDayKey(day, second);
      expect(TIBETAN_CALENDAR.regulateDay(year, month, key, "reject")).toBe(
        key,
      );
      expect(isoDateString(TIBETAN_CALENDAR.epochDayOf(year, month, key))).toBe(
        iso,
      );
    },
  );
});

/*
 * Intl era/monthCode NonISODateAdd. Tibetan 2025 M08 starts 2025-09-22 and prints 5 twice and no
 * 17, so its 20 is 2025-10-11; M10 starts 2025-11-21 and its only 30 is 2025-12-19.
 */
describe("add through the shared arithmetic", () => {
  it.each`
    name           | start           | duration         | constrain       | rejects  | label
    ${"Tibetan"}   | ${"2025-10-11"} | ${{ months: 1 }} | ${"2025-11-09"} | ${true}  | ${"20 is skipped, so 19"}
    ${"Tibetan"}   | ${"2025-11-20"} | ${{ months: 1 }} | ${"2025-12-19"} | ${true}  | ${"the second 30 becomes the only 30"}
    ${"Tibetan"}   | ${"2025-11-19"} | ${{ months: 1 }} | ${"2025-12-19"} | ${false} | ${"the first 30 becomes the only 30"}
    ${"Tibetan"}   | ${"2025-11-20"} | ${{}}            | ${"2025-11-20"} | ${false} | ${"a second day stays second"}
    ${"Mongolian"} | ${"2025-01-30"} | ${{ months: 1 }} | ${"2025-03-01"} | ${true}  | ${"1 is skipped, so the first day"}
    ${"Mongolian"} | ${"2025-03-01"} | ${{ days: -1 }}  | ${"2025-02-28"} | ${false} | ${"days are civil days"}
  `(
    "$name $start plus $duration is $constrain: $label",
    ({ name, start, duration, constrain, rejects }) => {
      const add = (overflow: "constrain" | "reject"): string =>
        isoDateString(
          computedDateAdd(
            CALENDARS[name as Name],
            epochOf(start),
            { ...ZERO, ...duration },
            overflow,
          ),
        );
      expect(add("constrain")).toBe(constrain);
      if (rejects) {
        expect(() => add("reject")).toThrow(RangeError);
      } else {
        expect(add("reject")).toBe(constrain);
      }
    },
  );
});

describe("until through the shared arithmetic", () => {
  it.each`
    from            | to              | unit       | expected
    ${"2025-11-19"} | ${"2025-11-20"} | ${"month"} | ${{ days: 1 }}
    ${"2025-10-11"} | ${"2025-11-09"} | ${"month"} | ${{ days: 29 }}
    ${"2025-10-11"} | ${"2025-11-10"} | ${"month"} | ${{ months: 1, days: 1 }}
    ${"2025-11-20"} | ${"2025-12-19"} | ${"month"} | ${{ days: 29 }}
  `(
    "Tibetan $from to $to by $unit is $expected",
    ({ from, to, unit, expected }) => {
      expect(
        computedDateUntil(TIBETAN_CALENDAR, epochOf(from), epochOf(to), unit),
      ).toEqual({ ...ZERO, ...expected });
    },
  );
});

describe("range", () => {
  it.each`
    name           | first                        | iso
    ${"Tibetan"}   | ${TIBETAN_FIRST_EPOCH_DAY}   | ${"1447-01-26"}
    ${"Mongolian"} | ${MONGOLIAN_FIRST_EPOCH_DAY} | ${"1747-02-10"}
  `(
    "$name reads from New Year $iso to +275760-09-13 and nothing past either",
    ({ name, first, iso }) => {
      const calendar = CALENDARS[name as Name];
      expect(isoDateString(first)).toBe(iso);
      expect([calendar.firstEpochDay, calendar.lastEpochDay]).toEqual([
        first,
        MAX_EPOCH_DAY,
      ]);
      expect(calendar.fullFieldsAt(first)).toMatchObject({
        year: Number(iso.slice(0, 4)),
        monthCode: "M01",
        day: 1,
        dayOfYear: 1,
      });
      for (const epochDay of [
        first - 1,
        MAX_EPOCH_DAY + 1,
        MIN_EPOCH_DAY,
        Number.NaN,
      ]) {
        expect(() => calendar.fieldsAt(epochDay)).toThrow(RangeError);
        expect(() => calendar.fullFieldsAt(epochDay)).toThrow(RangeError);
      }
    },
  );

  // From the mean motions and tables of Janson §7 in exact fractions.
  it.each`
    name           | monthCode
    ${"Tibetan"}   | ${"M06"}
    ${"Mongolian"} | ${"M07"}
  `(
    "$name reads +275760-09-13 as 275739 $monthCode 6",
    ({ name, monthCode }) => {
      expect(CALENDARS[name as Name].fullFieldsAt(MAX_EPOCH_DAY)).toMatchObject(
        {
          year: 275_739,
          month: 7,
          monthCode,
          day: 6,
          repeatedDay: null,
          dayOfYear: 184,
          daysInMonth: 30,
          daysInYear: 384,
          monthsInYear: 13,
        },
      );
    },
  );
});
