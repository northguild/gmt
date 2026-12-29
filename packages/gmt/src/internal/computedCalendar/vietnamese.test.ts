import { describe, expect, expectTypeOf, it } from "vitest";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import { vietnameseOracleCore } from "../../test/computedCalendar/vietnameseCore";
import { vietnameseRows } from "../../test/computedCalendar/vietnameseRows";
import type { VietnameseCalendarDate } from "../../types";
import {
  epochDayOf,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { lunisolarFieldsOf } from "../lunisolar/fields";
import { isoOfString } from "../lunisolar/testHelpers";
import { vietnameseYear } from "../lunisolar/vietnamYears";
import { computedDateAdd, computedDateUntil } from "./arithmetic";
import {
  buildVietnameseDateFromYear,
  readVietnameseDate,
  VIETNAMESE_CALENDAR,
  type VietnameseFields,
  vietnameseFieldsAt,
} from "./vietnamese";

describeCalendarOracle("vietnamese", {
  ...vietnameseOracleCore,
  rows: vietnameseRows,
});

/** A seeded generator, so every run draws the same dates. */
function seeded(seed: number): (n: number) => number {
  let state = seed;
  return (n) => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state % n;
  };
}

const epochOf = (iso: string): number => {
  const { year, month, day } = isoOfString(iso);
  return epochDayOf(year, month, day);
};

/** 2103-02-06, the last day of lunar 2102, where the year table ends. */
const LAST_DAY = epochOf("2103-02-06");

describe("Vietnamese core field shape", () => {
  it("returns the nine public fields, in the order of VietnameseCalendarDate", () => {
    expectTypeOf<VietnameseFields>().toEqualTypeOf<
      VietnameseFields & VietnameseCalendarDate
    >();
    expect(Object.keys(vietnameseFieldsAt(0))).toEqual([
      "year",
      "month",
      "monthCode",
      "day",
      "dayOfYear",
      "daysInMonth",
      "daysInYear",
      "monthsInYear",
      "inLeapYear",
    ]);
  });
});

describe("Vietnamese core anchors", () => {
  it("reads epoch day 0 (1970-01-01) as 1969 M11 24, day 320 of 355", () => {
    expect(vietnameseFieldsAt(0)).toEqual({
      year: 1969,
      month: 11,
      monthCode: "M11",
      day: 24,
      dayOfYear: 320,
      daysInMonth: 30,
      daysInYear: 355,
      monthsInYear: 12,
      inLeapYear: false,
    });
  });

  it("reads -271821-04-19 as year -271821 M03 17, day 76 of 354", () => {
    expect(vietnameseFieldsAt(MIN_EPOCH_DAY)).toEqual({
      year: -271_821,
      month: 3,
      monthCode: "M03",
      day: 17,
      dayOfYear: 76,
      daysInMonth: 30,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
    });
  });

  it("reads 2103-02-06, the last day of the table, as 2102 M12 29", () => {
    expect(vietnameseFieldsAt(LAST_DAY)).toEqual({
      year: 2102,
      month: 12,
      monthCode: "M12",
      day: 29,
      dayOfYear: 355,
      daysInMonth: 29,
      daysInYear: 355,
      monthsInYear: 12,
      inLeapYear: false,
    });
  });

  it.each`
    iso             | month | monthCode | day
    ${"1985-03-21"} | ${3}  | ${"M02L"} | ${1}
    ${"1985-04-20"} | ${4}  | ${"M03"}  | ${1}
  `(
    "reads $iso in 1985 as ordinal month $month, code $monthCode, day $day",
    ({ iso, month, monthCode, day }) => {
      expect(vietnameseFieldsAt(epochOf(iso))).toMatchObject({
        year: 1985,
        month,
        monthCode,
        day,
      });
    },
  );
});

describe("Vietnamese core range", () => {
  it.each`
    epochDay
    ${MIN_EPOCH_DAY - 1}
    ${LAST_DAY + 1}
    ${MAX_EPOCH_DAY}
    ${Number.NaN}
  `("vietnameseFieldsAt($epochDay) throws RangeError", ({ epochDay }) => {
    expect(() => vietnameseFieldsAt(epochDay)).toThrow(RangeError);
  });

  it.each([{ year: 2103 }, { year: 275_760 }])(
    "throws RangeError building M01 1 of $year, after the table",
    ({ year }) => {
      expect(() => buildVietnameseDateFromYear(year, "M01", 1)).toThrow(
        RangeError,
      );
    },
  );

  it.each`
    year        | monthCode | day   | expected
    ${-271_821} | ${"M03"}  | ${17} | ${"-271821-04-19"}
    ${-271_821} | ${"M03"}  | ${16} | ${""}
    ${2102}     | ${"M12"}  | ${29} | ${"2103-02-06"}
    ${2102}     | ${"M12"}  | ${30} | ${""}
  `(
    "builds $year $monthCode $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildVietnameseDateFromYear(year, monthCode, day)).toBe(expected);
    },
  );
});

describe("Vietnamese core round trips", () => {
  const blocks = Array.from({ length: 21 }, (_, i) => ({
    first: 1899 + i * 10,
    last: Math.min(1899 + i * 10 + 9, 2102),
  }));

  it.each(blocks)(
    "every day of $first to $last maps fields -> build -> the same date",
    ({ first, last }) => {
      const problems: string[] = [];
      for (
        let day = epochDayOf(first, 1, 1);
        day <= Math.min(epochDayOf(last, 12, 31), LAST_DAY);
        day++
      ) {
        const { year, monthCode, day: dayOfMonth } = vietnameseFieldsAt(day);
        const back = buildVietnameseDateFromYear(year, monthCode, dayOfMonth);
        if (back !== isoDateString(day)) {
          problems.push(`${isoDateString(day)} came back as ${back}`);
        }
      }
      expect(problems).toEqual([]);
    },
  );

  it.each([
    { end: "first", start: MIN_EPOCH_DAY },
    { end: "last", start: LAST_DAY - 1_999 },
  ])("2,000 days at the $end end of the range round-trip", ({ start }) => {
    const problems: string[] = [];
    for (let day = start; day < start + 2_000; day++) {
      const { year, monthCode, day: dayOfMonth } = vietnameseFieldsAt(day);
      const back = buildVietnameseDateFromYear(year, monthCode, dayOfMonth);
      if (back !== isoDateString(day)) {
        problems.push(`${isoDateString(day)} came back as ${back}`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("Vietnamese year shape", () => {
  it("holds for 1960 to 2101: lengths add up, leap years have one L code after its number", () => {
    const problems: string[] = [];
    for (let year = 1960; year <= 2101; year++) {
      const newYear = VIETNAMESE_CALENDAR.epochDayOf(year, 1, 1);
      const fields = vietnameseFieldsAt(newYear);
      const { monthsInYear } = fields;
      const codes: string[] = [];
      let total = 0;
      for (let month = 1; month <= monthsInYear; month++) {
        total += VIETNAMESE_CALENDAR.daysInMonth(year, month);
        codes.push(
          vietnameseFieldsAt(VIETNAMESE_CALENDAR.epochDayOf(year, month, 1))
            .monthCode,
        );
      }
      const [least, most] = monthsInYear === 12 ? [353, 355] : [383, 385];
      const leaps = codes.filter((code) => code.endsWith("L"));
      if (fields.daysInYear !== total) problems.push(`${year}: days in year`);
      if (total < least || total > most)
        problems.push(`${year}: length ${total}`);
      if (monthsInYear !== 12 && monthsInYear !== 13)
        problems.push(`${year}: months`);
      if (fields.inLeapYear !== (monthsInYear === 13))
        problems.push(`${year}: leap flag`);
      if (leaps.length !== (monthsInYear === 13 ? 1 : 0))
        problems.push(`${year}: leap count`);
      for (const leap of leaps) {
        if (codes[codes.indexOf(leap) - 1] !== leap.slice(0, -1)) {
          problems.push(`${year}: ${leap} does not follow its number`);
        }
      }
      if (newYear + total !== VIETNAMESE_CALENDAR.epochDayOf(year + 1, 1, 1)) {
        problems.push(`${year}: next New Year`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("Vietnamese inverse of add and diff", () => {
  const units = ["year", "month", "week", "day"] as const;
  const FIRST = epochDayOf(1940, 1, 1);
  const SPAN = LAST_DAY + 1 - FIRST;
  const pairs = (() => {
    const next = seeded(119);
    return Array.from({ length: 10_000 }, () => ({
      a: FIRST + next(SPAN),
      b: FIRST + next(SPAN),
    }));
  })();
  const chunks = Array.from({ length: 4 }, (_, i) => ({
    chunk: i + 1,
    pairs: pairs.slice(i * 2_500, (i + 1) * 2_500),
  }));
  const cases = units.flatMap((unit) =>
    chunks.map((c) => ({ unit, chunk: c.chunk, pairs: c.pairs })),
  );
  it.each(cases)(
    "add(a, diff(a, b, $unit)) is b for seeded pairs, chunk $chunk",
    ({ unit, pairs: chunkPairs }) => {
      const problems: string[] = [];
      for (const { a, b } of chunkPairs) {
        const diff = computedDateUntil(VIETNAMESE_CALENDAR, a, b, unit);
        const sum = computedDateAdd(VIETNAMESE_CALENDAR, a, diff, "constrain");
        if (sum !== b)
          problems.push(`${isoDateString(a)} -> ${isoDateString(b)}`);
      }
      expect(problems).toEqual([]);
    },
  );

  it.each(units.map((unit) => ({ unit })))(
    "add(a, diff(a, b, $unit)) is b for 500 pairs whose start is in a leap month",
    ({ unit }) => {
      const next = seeded(1987);
      const problems: string[] = [];
      let checked = 0;
      while (checked < 500) {
        const a = FIRST + next(SPAN);
        if (!vietnameseFieldsAt(a).monthCode.endsWith("L")) continue;
        const b = FIRST + next(SPAN);
        const diff = computedDateUntil(VIETNAMESE_CALENDAR, a, b, unit);
        const sum = computedDateAdd(VIETNAMESE_CALENDAR, a, diff, "constrain");
        if (sum !== b)
          problems.push(`${isoDateString(a)} -> ${isoDateString(b)}`);
        checked++;
      }
      expect(problems).toEqual([]);
    },
  );
});

describe("Vietnamese against chinese", () => {
  const LAST_SHARED = epochOf("1967-12-30");

  it("gives chinese's year, code and day for 2,000 seeded dates up to 1967-12-30", () => {
    const next = seeded(1967);
    const problems: string[] = [];
    for (let i = 0; i < 2_000; i++) {
      const day = MIN_EPOCH_DAY + next(LAST_SHARED - MIN_EPOCH_DAY + 1);
      const iso = isoDateString(day);
      const { year, monthCode, day: dayOfMonth } = vietnameseFieldsAt(day);
      const china = lunisolarFieldsOf(isoOfString(iso), "chinese");
      if (
        year !== china.year ||
        monthCode !== china.monthCode ||
        dayOfMonth !== china.day
      ) {
        problems.push(iso);
      }
    }
    expect(problems).toEqual([]);
  });

  it("reads 1,917 days from 1967-12-31 to 2103-02-06 differently from chinese", () => {
    let differing = 0;
    for (let day = epochOf("1967-12-31"); day <= LAST_DAY; day++) {
      const { year, monthCode, day: dayOfMonth } = vietnameseFieldsAt(day);
      const china = lunisolarFieldsOf(
        isoOfString(isoDateString(day)),
        "chinese",
      );
      if (
        year !== china.year ||
        monthCode !== china.monthCode ||
        dayOfMonth !== china.day
      ) {
        differing++;
      }
    }
    expect(differing).toBe(1_917);
  });
});

describe("Vietnamese contract members", () => {
  it("counts 30 days in 1985's leap month M02L (ordinal 3)", () => {
    expect(VIETNAMESE_CALENDAR.daysInMonth(1985, 3)).toBe(30);
  });

  it.each`
    year    | month | expectedYear | expectedMonth
    ${1985} | ${14} | ${1986}      | ${1}
    ${1986} | ${0}  | ${1985}      | ${13}
    ${1985} | ${13} | ${1985}      | ${13}
  `(
    "balanceMonth($year, $month) is ($expectedYear, $expectedMonth)",
    ({ year, month, expectedYear, expectedMonth }) => {
      expect(VIETNAMESE_CALENDAR.balanceMonth(year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );

  it("counts one month from 1985's last month to 1986's first, both directions", () => {
    expect(VIETNAMESE_CALENDAR.monthsBetween(1985, 13, 1986, 1)).toBe(1);
    expect(VIETNAMESE_CALENDAR.monthsBetween(1986, 1, 1985, 13)).toBe(-1);
  });

  it.each`
    code      | overflow       | ordinal
    ${"M02L"} | ${"reject"}    | ${3}
    ${"M03"}  | ${"reject"}    | ${4}
    ${"M02L"} | ${"constrain"} | ${3}
  `(
    "ordinalOfMonthCode(1985, $code, $overflow) is $ordinal",
    ({ code, overflow, ordinal }) => {
      expect(VIETNAMESE_CALENDAR.ordinalOfMonthCode(1985, code, overflow)).toBe(
        ordinal,
      );
    },
  );

  it.each(["M13", "M00", "M02L ", "m01"])(
    "ordinalOfMonthCode rejects '%s'",
    (code) => {
      expect(() =>
        VIETNAMESE_CALENDAR.ordinalOfMonthCode(1985, code, "reject"),
      ).toThrow(RangeError);
    },
  );

  it("rejects M03L in 1985 under reject and moves it to M03 under constrain", () => {
    expect(() =>
      VIETNAMESE_CALENDAR.ordinalOfMonthCode(1985, "M03L", "reject"),
    ).toThrow(RangeError);
    expect(
      VIETNAMESE_CALENDAR.ordinalOfMonthCode(1985, "M03L", "constrain"),
    ).toBe(4);
  });
});

describe("Vietnamese date helpers", () => {
  it("reads an ISO date and returns null for a bad one", () => {
    expect(readVietnameseDate("1985-03-21")).toMatchObject({
      year: 1985,
      monthCode: "M02L",
      day: 1,
    });
    expect(readVietnameseDate("2024-02-30")).toBeNull();
    expect(readVietnameseDate("2026-12-20[u-ca=chinese]")).toBeNull();
    expect(readVietnameseDate(20_261_220)).toBeNull();
  });

  it.each`
    year    | monthCode | day    | expected
    ${2026} | ${"M01"}  | ${1}   | ${"2026-02-17"}
    ${1985} | ${"M02L"} | ${30}  | ${"1985-04-19"}
    ${1985} | ${"M02L"} | ${31}  | ${""}
    ${1985} | ${"M01"}  | ${0}   | ${""}
    ${1.5}  | ${"M01"}  | ${1}   | ${""}
    ${1985} | ${"M01"}  | ${1.5} | ${""}
    ${1985} | ${1}      | ${1}   | ${""}
  `(
    "builds $year $monthCode $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildVietnameseDateFromYear(year, monthCode, day)).toBe(expected);
    },
  );

  it.each`
    year    | monthCode
    ${1986} | ${"M02L"}
    ${1985} | ${"M13"}
    ${1985} | ${"m01"}
  `(
    "build of $year $monthCode throws RangeError: the year has no such month",
    ({ year, monthCode }) => {
      expect(() => buildVietnameseDateFromYear(year, monthCode, 1)).toThrow(
        RangeError,
      );
    },
  );

  it("starts year 1985 on the date vietnameseYear gives", () => {
    expect(vietnameseYear(1985).newYearEpochDays).toBe(epochOf("1985-01-21"));
  });
});
