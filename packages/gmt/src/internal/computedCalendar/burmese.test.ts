import { describe, expect, it } from "vitest";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import { burmeseOracleCore } from "../../test/computedCalendar/burmeseCore";
import { BURMESE_ROWS } from "../../test/computedCalendar/burmeseRows";
import { epochDayOf, isoDateString, MAX_EPOCH_DAY } from "../epochDay";
import { isoOfString } from "../lunisolar/testHelpers";
import { computeDaysInMonth } from "../lunisolar/yearData";
import { computedDateAdd, computedDateUntil } from "./arithmetic";
import {
  BURMESE_CALENDAR,
  BURMESE_FIRST_EPOCH_DAY,
  BURMESE_LUNAR_MONTH,
  buildBurmeseDateFromYear,
  burmeseFieldsAt,
  burmeseYear,
  readBurmeseDate,
} from "./burmese";

describeCalendarOracle("burmese", { ...burmeseOracleCore, rows: BURMESE_ROWS });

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

const FIRST_YEAR = 1217;
// The lunar year that holds +275760-09-13: ME 275110, whose New Year falls in April.
const LAST_YEAR = 275_110;

describe("Burmese core field shape", () => {
  it("returns the twelve fields in order", () => {
    expect(Object.keys(burmeseFieldsAt(0))).toEqual([
      "year",
      "month",
      "monthCode",
      "day",
      "dayOfYear",
      "daysInMonth",
      "daysInYear",
      "monthsInYear",
      "inLeapYear",
      "solarYear",
      "moonPhase",
      "fortnightDay",
    ]);
  });
});

describe("Burmese core range", () => {
  it("starts on 1855-04-15, New Year's Day of 1217 ME", () => {
    expect(isoDateString(BURMESE_FIRST_EPOCH_DAY)).toBe("1855-04-15");
  });

  it("reads 1855-04-15 as 1217 M01 29, the last day of Tagu and the first day of ME 1217, a little watat year", () => {
    expect(burmeseFieldsAt(BURMESE_FIRST_EPOCH_DAY)).toEqual({
      year: 1217,
      month: 1,
      monthCode: "M01",
      day: 29,
      dayOfYear: 29,
      daysInMonth: 29,
      daysInYear: 384,
      monthsInYear: 13,
      inLeapYear: true,
      solarYear: 1217,
      moonPhase: "new",
      fortnightDay: 14,
    });
  });

  // 1855-04-14 is 1217 M01 28 of ME 1216, a day before the range.
  it.each`
    iso                | epochDay
    ${"1855-04-14"}    | ${BURMESE_FIRST_EPOCH_DAY - 1}
    ${"+275760-09-14"} | ${MAX_EPOCH_DAY + 1}
  `("burmeseFieldsAt($iso) throws RangeError", ({ epochDay }) => {
    expect(() => burmeseFieldsAt(epochDay)).toThrow(RangeError);
  });

  it.each`
    value
    ${"1855-04-14"}
    ${"2024-02-30"}
    ${"2024-04-17[u-ca=chinese]"}
    ${20_240_417}
  `("readBurmeseDate($value) is null", ({ value }) => {
    expect(readBurmeseDate(value)).toBeNull();
  });

  it("reads +275760-09-13, the last day of Temporal's range, in lunar year 275110", () => {
    expect(burmeseFieldsAt(MAX_EPOCH_DAY)).toMatchObject({
      year: LAST_YEAR,
    });
  });

  it.each`
    year          | why
    ${1204}       | ${"below the first year read"}
    ${275_201}    | ${"past the last year read"}
    ${1388.5}     | ${"not an integer"}
    ${Number.NaN} | ${"not a number"}
  `("burmeseYear($year) throws RangeError: $why", ({ year }) => {
    expect(() => burmeseYear(year)).toThrow(RangeError);
  });
});

describe("Burmese era edges", () => {
  // 1 Tagu of each year: Irwin (1909) Tables I and II.
  it.each`
    year    | iso
    ${1216} | ${"1854-03-29"}
    ${1217} | ${"1855-03-18"}
    ${1311} | ${"1949-03-29"}
    ${1312} | ${"1950-03-18"}
  `("lunar year $year starts on $iso", ({ year, iso }) => {
    expect(isoDateString(burmeseYear(year).newYearEpochDays)).toBe(iso);
  });

  // Waso (the second Waso in a watat year) full moon of each year that has an exception.
  it.each`
    year    | iso             | why
    ${1234} | ${"1872-07-20"} | ${"full moon a day later, big watat"}
    ${1261} | ${"1899-07-21"} | ${"full moon a day earlier"}
    ${1263} | ${"1901-07-30"} | ${"watat by exception"}
    ${1264} | ${"1902-07-19"} | ${"common by exception"}
    ${1344} | ${"1982-08-04"} | ${"watat by exception"}
    ${1345} | ${"1983-07-24"} | ${"common by exception, 354 days after 1344's"}
    ${1377} | ${"2015-07-31"} | ${"full moon a day later"}
  `(
    "lunar year $year has its Waso full moon on $iso ($why)",
    ({ year, iso }) => {
      expect(burmeseFieldsAt(epochOf(iso))).toMatchObject({
        year,
        monthCode: "M04",
        day: 15,
        moonPhase: "full",
      });
    },
  );

  // Irwin 1909 and Yan Naing Aye § "Month lengths": Tagu 29, Kason 30, Nayon 29/30, [1st Waso 30],
  // Waso 30, Wagaung 29, Tawthalin 30, Thadingyut 29, Tazaungmon 30, Nadaw 29, Pyatho 30,
  // Tabodwe 29, Tabaung 30.
  it.each`
    year    | month | length | why
    ${1386} | ${1}  | ${29}  | ${"Tagu"}
    ${1386} | ${2}  | ${30}  | ${"Kason"}
    ${1386} | ${4}  | ${30}  | ${"Waso of a common year"}
    ${1386} | ${5}  | ${29}  | ${"Wagaung of a common year"}
    ${1386} | ${12} | ${30}  | ${"Tabaung of a common year"}
    ${1385} | ${4}  | ${30}  | ${"first Waso"}
    ${1385} | ${5}  | ${30}  | ${"Waso after first Waso"}
    ${1385} | ${6}  | ${29}  | ${"Wagaung of a watat year"}
    ${1385} | ${13} | ${30}  | ${"Tabaung of a watat year"}
  `(
    "lunar year $year month $month has $length days ($why)",
    ({ year, month, length }) => {
      expect(BURMESE_CALENDAR.daysInMonth(year, month)).toBe(length);
    },
  );

  it.each`
    year    | daysInYear | nayon | inLeapYear
    ${1344} | ${384}     | ${29} | ${true}
    ${1345} | ${354}     | ${29} | ${false}
    ${1385} | ${385}     | ${30} | ${true}
    ${1386} | ${354}     | ${29} | ${false}
  `(
    "lunar year $year has $daysInYear days and a $nayon-day Nayon",
    ({ year, daysInYear, nayon, inLeapYear }) => {
      expect(BURMESE_CALENDAR.daysInMonth(year, 3)).toBe(nayon);
      expect(burmeseFieldsAt(burmeseYear(year).newYearEpochDays)).toMatchObject(
        { daysInYear, inLeapYear },
      );
    },
  );

  it.each`
    iso             | year    | monthCode | day  | solarYear | why
    ${"1950-04-16"} | ${1312} | ${"M02"}  | ${1} | ${1311}   | ${"Hnaung Kason, the last day of ME 1311"}
    ${"1950-04-17"} | ${1312} | ${"M02"}  | ${2} | ${1312}   | ${"the first New Year's Day of the third era"}
  `(
    "reads $iso as $year $monthCode $day of ME $solarYear ($why)",
    ({ iso, year, monthCode, day, solarYear }) => {
      expect(burmeseFieldsAt(epochOf(iso))).toMatchObject({
        year,
        monthCode,
        day,
        solarYear,
      });
    },
  );
});

describe("Burmese dates", () => {
  it.each`
    iso             | year    | month | monthCode | day   | solarYear | moonPhase   | fortnightDay | why
    ${"2024-04-16"} | ${1386} | ${1}  | ${"M01"}  | ${8}  | ${1385}   | ${"waxing"} | ${8}         | ${"Hnaung Tagu, Atat day"}
    ${"2024-04-17"} | ${1386} | ${1}  | ${"M01"}  | ${9}  | ${1386}   | ${"waxing"} | ${9}         | ${"New Year's Day"}
    ${"2026-04-16"} | ${1388} | ${2}  | ${"M02"}  | ${1}  | ${1387}   | ${"waxing"} | ${1}         | ${"Hnaung Kason"}
    ${"2026-06-14"} | ${1388} | ${3}  | ${"M03"}  | ${30} | ${1388}   | ${"new"}    | ${15}        | ${"Nayon 30 of a big watat year"}
    ${"2015-07-01"} | ${1377} | ${4}  | ${"M03L"} | ${15} | ${1377}   | ${"full"}   | ${15}        | ${"first Waso full moon"}
    ${"2015-07-31"} | ${1377} | ${5}  | ${"M04"}  | ${15} | ${1377}   | ${"full"}   | ${15}        | ${"second Waso full moon"}
    ${"2015-08-01"} | ${1377} | ${5}  | ${"M04"}  | ${16} | ${1377}   | ${"waning"} | ${1}         | ${"the first waning day"}
  `(
    "reads $iso as $year $monthCode $day ($why)",
    ({
      iso,
      year,
      month,
      monthCode,
      day,
      solarYear,
      moonPhase,
      fortnightDay,
    }) => {
      expect(burmeseFieldsAt(epochOf(iso))).toMatchObject({
        year,
        month,
        monthCode,
        day,
        solarYear,
        moonPhase,
        fortnightDay,
      });
    },
  );

  it("gives 2026-06-14 day 89 of 385 in a 13-month year", () => {
    expect(burmeseFieldsAt(epochOf("2026-06-14"))).toMatchObject({
      dayOfYear: 89,
      daysInYear: 385,
      monthsInYear: 13,
      inLeapYear: true,
    });
  });
});

describe("Burmese year shape over the whole range", () => {
  const SY = 1_577_917_828 / 4_320_000;
  // New Year's Day of ME `year`, epoch day: the day after the solar year's start (Atat).
  const newYearOf = (year: number) =>
    Math.ceil(SY * year + 1_954_168.050_623 + 0.5) - 2_440_588;

  // Four blocks keep each test short. Each block counts months from its own first year; the year
  // after its last is checked too, so the blocks chain back to 1217, where the count is 0.
  const BLOCK = Math.ceil((LAST_YEAR - FIRST_YEAR + 1) / 4);
  const blocks = Array.from({ length: 4 }, (_, i) => ({
    first: FIRST_YEAR + i * BLOCK,
    last: Math.min(FIRST_YEAR + (i + 1) * BLOCK - 1, LAST_YEAR),
  }));

  it.each(blocks)(
    "holds for lunar years $first to $last: lengths add up, New Year falls inside, months count from 1217",
    ({ first, last }) => {
      const problems: string[] = [];
      const monthsToFirst = BURMESE_CALENDAR.monthsBetween(
        FIRST_YEAR,
        1,
        first,
        1,
      );
      if (first === FIRST_YEAR && monthsToFirst !== 0) {
        problems.push("1217: months from 1217");
      }
      let monthsBefore = monthsToFirst;
      for (let year = first; year <= last; year++) {
        const data = burmeseYear(year);
        const next = burmeseYear(year + 1).newYearEpochDays;
        const length = next - data.newYearEpochDays;
        const months = data.leapMonth === 0 ? 12 : 13;
        let total = 0;
        for (let month = 1; month <= months; month++) {
          total += computeDaysInMonth(data.monthLengths, month);
        }
        const nayon = computeDaysInMonth(data.monthLengths, 3);
        const expected = data.leapMonth === 0 ? 354 : nayon === 30 ? 385 : 384;
        if (length !== total || length !== expected) {
          problems.push(`${year}: length ${length}, months ${total}`);
        }
        if (data.leapMonth === 0 && nayon !== 29) {
          problems.push(`${year}: 30-day Nayon in a common year`);
        }
        const newYear = newYearOf(year);
        if (newYear < data.newYearEpochDays || newYear >= next) {
          problems.push(`${year}: New Year outside its lunar year`);
        }
        monthsBefore += months;
        // `monthsFromYear` rounds this quotient, so its distance from a whole number is the margin.
        const quotient =
          (next - burmeseYear(FIRST_YEAR).newYearEpochDays) /
          BURMESE_LUNAR_MONTH;
        if (Math.abs(quotient - Math.round(quotient)) >= 0.25) {
          problems.push(`${year + 1}: rounding margin ${quotient}`);
        }
        if (
          BURMESE_CALENDAR.monthsBetween(FIRST_YEAR, 1, year + 1, 1) !==
          monthsBefore
        ) {
          problems.push(`${year + 1}: months from 1217`);
        }
      }
      expect(problems).toEqual([]);
    },
  );
});

describe("Burmese round trips", () => {
  const first = BURMESE_FIRST_EPOCH_DAY;
  const blocks = [
    { from: "1855-04-15", start: first, end: epochOf("1900-01-01") },
    {
      from: "1900-01-01",
      start: epochOf("1900-01-01"),
      end: epochOf("1950-01-01"),
    },
    {
      from: "1950-01-01",
      start: epochOf("1950-01-01"),
      end: epochOf("2000-01-01"),
    },
    {
      from: "2000-01-01",
      start: epochOf("2000-01-01"),
      end: epochOf("2050-01-01"),
    },
    {
      from: "+275755-01-01",
      start: MAX_EPOCH_DAY - 1_999,
      end: MAX_EPOCH_DAY + 1,
    },
  ];

  it.each(blocks)(
    "every day from $from in its block reads and builds back to the same date, one day after the last",
    ({ start, end }) => {
      const problems: string[] = [];
      let previous = burmeseFieldsAt(start);
      for (let day = start; day < end; day++) {
        const fields = burmeseFieldsAt(day);
        const back = buildBurmeseDateFromYear(
          fields.year,
          fields.monthCode,
          fields.day,
        );
        if (back !== isoDateString(day)) {
          problems.push(`${isoDateString(day)} came back as ${back}`);
        }
        if (
          day > start &&
          fields.day !== previous.day + 1 &&
          !(fields.day === 1 && previous.day === previous.daysInMonth)
        ) {
          problems.push(`${isoDateString(day)} does not follow the day before`);
        }
        previous = fields;
      }
      expect(problems).toEqual([]);
    },
  );
});

describe("Burmese contract members", () => {
  it.each`
    year    | month  | expectedYear | expectedMonth | why
    ${1385} | ${14}  | ${1386}      | ${1}          | ${"1385 has 13 months"}
    ${1386} | ${0}   | ${1385}      | ${13}         | ${"back into a watat year"}
    ${1386} | ${13}  | ${1387}      | ${1}          | ${"1386 has 12 months"}
    ${1386} | ${12}  | ${1386}      | ${12}         | ${"already in range"}
    ${1386} | ${-24} | ${1384}      | ${1}          | ${"two years back, 1384 and 1385 have 12 and 13 months"}
  `(
    "balanceMonth($year, $month) is ($expectedYear, $expectedMonth): $why",
    ({ year, month, expectedYear, expectedMonth }) => {
      expect(BURMESE_CALENDAR.balanceMonth(year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );

  it("balanceMonth agrees with monthsBetween for 2,000 seeded month counts up to 1,000,000 either way", () => {
    const next = seeded(122);
    const problems: string[] = [];
    for (let i = 0; i < 2_000; i++) {
      const count = next(2_000_001) - 1_000_000;
      const year = 140_000 + next(1_000);
      const month = 1 + next(12);
      const target = BURMESE_CALENDAR.balanceMonth(year, month + count);
      const months = target.month;
      const inYear = burmeseYear(target.year).leapMonth === 0 ? 12 : 13;
      if (
        months < 1 ||
        months > inYear ||
        BURMESE_CALENDAR.monthsBetween(
          year,
          month,
          target.year,
          target.month,
        ) !== count
      ) {
        problems.push(`${year} ${month} + ${count}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("counts one month from 1385's last month to 1386's first, both directions", () => {
    expect(BURMESE_CALENDAR.monthsBetween(1385, 13, 1386, 1)).toBe(1);
    expect(BURMESE_CALENDAR.monthsBetween(1386, 1, 1385, 13)).toBe(-1);
  });

  it.each`
    year    | code      | overflow       | why
    ${1385} | ${"M05L"} | ${"constrain"} | ${"a leap code other than M03L is invalid whatever the overflow"}
    ${1386} | ${"M05L"} | ${"constrain"} | ${"the same in a common year"}
    ${1385} | ${"M04L"} | ${"constrain"} | ${"M04L is invalid too"}
    ${1385} | ${"M05L"} | ${"reject"}    | ${"and with reject"}
  `(
    "ordinalOfMonthCode($year, $code, $overflow) throws: $why",
    ({ year, code, overflow }) => {
      expect(() =>
        BURMESE_CALENDAR.ordinalOfMonthCode(year, code, overflow),
      ).toThrow(RangeError);
    },
  );

  it.each`
    year    | code      | overflow       | ordinal | why
    ${1385} | ${"M03L"} | ${"reject"}    | ${4}    | ${"first Waso of a watat year"}
    ${1385} | ${"M04"}  | ${"reject"}    | ${5}    | ${"Waso after the first Waso"}
    ${1385} | ${"M03"}  | ${"reject"}    | ${3}    | ${"Nayon"}
    ${1385} | ${"M12"}  | ${"reject"}    | ${13}   | ${"Tabaung of a watat year"}
    ${1386} | ${"M03L"} | ${"constrain"} | ${4}    | ${"a common year constrains first Waso forward to Waso"}
    ${1386} | ${"M04"}  | ${"reject"}    | ${4}    | ${"Waso of a common year"}
  `(
    "ordinalOfMonthCode($year, $code, $overflow) is $ordinal: $why",
    ({ year, code, overflow, ordinal }) => {
      expect(BURMESE_CALENDAR.ordinalOfMonthCode(year, code, overflow)).toBe(
        ordinal,
      );
    },
  );

  it.each`
    year    | code
    ${1386} | ${"M03L"}
    ${1385} | ${"M04L"}
    ${1385} | ${"M13"}
    ${1385} | ${"M00"}
    ${1385} | ${"m01"}
  `(
    "ordinalOfMonthCode($year, '$code', reject) throws RangeError",
    ({ year, code }) => {
      expect(() =>
        BURMESE_CALENDAR.ordinalOfMonthCode(year, code, "reject"),
      ).toThrow(RangeError);
    },
  );

  it("orders first Waso between Nayon and Waso", () => {
    const keys = ["M03", "M03L", "M04"].map((code) =>
      BURMESE_CALENDAR.monthCodeKey(code),
    );
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
  });

  it("reads and refuses on the calendar's own range", () => {
    expect(BURMESE_CALENDAR.firstEpochDay).toBe(BURMESE_FIRST_EPOCH_DAY);
    expect(BURMESE_CALENDAR.lastEpochDay).toBe(MAX_EPOCH_DAY);
    expect(BURMESE_CALENDAR.fieldsAt(epochOf("2015-07-01"))).toMatchObject({
      year: 1377,
      monthCode: "M03L",
    });
  });
});

describe("Burmese inverse of add and diff", () => {
  const units = ["year", "month", "week", "day"] as const;
  const FIRST = BURMESE_FIRST_EPOCH_DAY;
  const SPAN = epochOf("2200-01-01") - FIRST;
  const pairs = (() => {
    const next = seeded(1385);
    return Array.from({ length: 2_000 }, () => ({
      a: FIRST + next(SPAN),
      b: FIRST + next(SPAN),
    }));
  })();

  it.each(units.map((unit) => ({ unit })))(
    "add(a, diff(a, b, $unit)) is b for 2,000 seeded pairs",
    ({ unit }) => {
      const problems: string[] = [];
      for (const { a, b } of pairs) {
        const diff = computedDateUntil(BURMESE_CALENDAR, a, b, unit);
        const sum = computedDateAdd(BURMESE_CALENDAR, a, diff, "constrain");
        if (sum !== b)
          problems.push(`${isoDateString(a)} -> ${isoDateString(b)}`);
      }
      expect(problems).toEqual([]);
    },
  );

  it("adds 200,000 years and 2,000,000 months from 1388 M09 12", () => {
    const start = BURMESE_CALENDAR.epochDayOf(1388, 10, 12);
    const zero = { years: 0, months: 0, weeks: 0, days: 0 };
    const byYears = computedDateAdd(
      BURMESE_CALENDAR,
      start,
      { ...zero, years: 200_000 },
      "constrain",
    );
    expect(burmeseFieldsAt(byYears)).toMatchObject({
      year: 201_388,
      monthCode: "M09",
      day: 12,
    });
    const byMonths = computedDateAdd(
      BURMESE_CALENDAR,
      start,
      { ...zero, months: 2_000_000 },
      "constrain",
    );
    expect(
      computedDateUntil(BURMESE_CALENDAR, start, byMonths, "month").months,
    ).toBe(2_000_000);
  });
});

describe("Burmese builder", () => {
  it.each`
    year    | monthCode | day    | expected        | why
    ${1388} | ${"M03"}  | ${30}  | ${"2026-06-14"} | ${"Nayon 30 of a big watat year"}
    ${1386} | ${"M03"}  | ${30}  | ${""}           | ${"Nayon has 29 days in a common year"}
    ${1386} | ${"M01"}  | ${0}   | ${""}           | ${"no day 0"}
    ${1377} | ${"M03L"} | ${15}  | ${"2015-07-01"} | ${"first Waso full moon"}
    ${1217} | ${"M01"}  | ${29}  | ${"1855-04-15"} | ${"the first day of the range"}
    ${1217} | ${"M01"}  | ${28}  | ${""}           | ${"a day before the range"}
    ${1216} | ${"M12"}  | ${30}  | ${""}           | ${"a year before the range"}
    ${1.5}  | ${"M01"}  | ${1}   | ${""}           | ${"a year that is not an integer"}
    ${1386} | ${"M01"}  | ${1.5} | ${""}           | ${"a day that is not an integer"}
    ${1386} | ${1}      | ${1}   | ${""}           | ${"a month code that is not a string"}
  `(
    "buildBurmeseDateFromYear($year, $monthCode, $day) is '$expected': $why",
    ({ year, monthCode, day, expected }) => {
      expect(buildBurmeseDateFromYear(year, monthCode, day)).toBe(expected);
    },
  );

  it.each`
    year    | monthCode | why
    ${1386} | ${"M03L"} | ${"a common year has no first Waso"}
    ${1386} | ${"M13"}  | ${"no 13th month code"}
    ${1200} | ${"M01"}  | ${"a year the core does not read"}
  `(
    "buildBurmeseDateFromYear($year, $monthCode, 1) throws RangeError: $why",
    ({ year, monthCode }) => {
      expect(() => buildBurmeseDateFromYear(year, monthCode, 1)).toThrow(
        RangeError,
      );
    },
  );

  it("reads an ISO date string", () => {
    expect(readBurmeseDate("2015-07-31")).toMatchObject({
      year: 1377,
      monthCode: "M04",
      day: 15,
    });
  });
});
