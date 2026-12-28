/*
 * A `ComputedCalendar` over a table of lunar months whose days are tithis: civil days numbered by
 * the lunar day current at sunrise, so that a number can be skipped or printed on two days. The
 * table is handed in, so each calendar's bundle holds only its own, and everything that names a
 * calendar (its range, its table, its eras and its month names) stays with the caller.
 *
 * Inside the contract `day` is the sort key `lunarDayKey` gives, with the tithi counted 1 to 30
 * through the month. A table numbers a leap month as the common month that follows it; its month
 * code is `MnnL`, the leap month after `Mnn` (Intl era/monthCode), so the leap month before month 1
 * is `M00L`. A table may start part way through its first year: ordinal months count the months the table holds, and a
 * month it does not hold is a RangeError.
 */
import { periodIndexOf } from "../epochDay";
import type { TithiMonthTable } from "../lunisolar/tithiMonthTable";
import type { ComputedCalendar } from "./contract";
import { lunarDayKey } from "./lunarDay";
import { monthCodeKey, readMonthCode } from "./monthCode";

/** What one calendar gives the factory. */
export interface TithiMonthsDefinition {
  /** First epoch day the calendar reads; it may fall inside the table's first month. */
  firstEpochDay: number;
  /** Last epoch day the calendar reads; the table may run further. */
  lastEpochDay: number;
  /** The decoded table. Called on every read, never while the calendar is built. */
  months: () => TithiMonthTable;
}

/** One civil day of the table. */
export interface TithiDay {
  /** The month's index in the table, from 0. */
  monthIndex: number;
  /** The table's year. */
  year: number;
  /** 1 to 12: of a leap month, the number of the common month after it. */
  monthNumber: number;
  isLeap: boolean;
  monthCode: string;
  /** Lunar day of the month, 1 to 30. */
  tithi: number;
  /** Which of two days this is when the tithi is printed twice, else `null`. */
  repeatedDay: "first" | "second" | null;
}

/** The shared contract plus the reads and the build a tithi calendar's functions need. */
export interface TithiMonthsCalendar extends ComputedCalendar {
  /**
   * The day `epochDay` names.
   * @throws RangeError outside the calendar's range
   */
  dayAt(epochDay: number): TithiDay;
  /**
   * The epoch day of one tithi. Nothing moves to another day or month.
   * @throws RangeError for a month the year lacks, a tithi the month skips, a second day of a tithi
   * with one, or a day outside the calendar's range
   */
  epochDayOfTithi(
    year: number,
    monthCode: string,
    tithi: number,
    second: boolean,
  ): number;
}

const TITHIS = 30;
const TITHIS_PER_FORTNIGHT = 15;

/** A lunar day of the month, 1 to 30, as its fortnight and the day in that fortnight, 1 to 15. */
export function splitTithi(tithi: number): { dark: boolean; day: number } {
  const dark = tithi > TITHIS_PER_FORTNIGHT;

  return { dark, day: tithi - (dark ? TITHIS_PER_FORTNIGHT : 0) };
}

/** The lunar day of the month, 1 to 30, that is day `day` of the bright or the dark fortnight. */
export function joinTithi(dark: boolean, day: number): number {
  return day + (dark ? TITHIS_PER_FORTNIGHT : 0);
}

/** How many civil days of month `index` a tithi has: 0 when skipped, 2 when repeated. */
function daysOfTithi(
  table: TithiMonthTable,
  index: number,
  tithi: number,
): number {
  const { skippedTithis: skipped, repeatedTithis: repeated } = table;
  const first = 2 * index;
  if (skipped[first] === tithi || skipped[first + 1] === tithi) return 0;

  return repeated[first] === tithi || repeated[first + 1] === tithi ? 2 : 1;
}

/**
 * Civil days of month `index` before `tithi`: the offset of its first day, or, for a skipped tithi,
 * of the next one's. A month skips two numbers and repeats two at most.
 */
export function offsetOfTithi(
  table: TithiMonthTable,
  index: number,
  tithi: number,
): number {
  let offset = tithi - 1;
  for (let place = 2 * index; place < 2 * index + 2; place++) {
    const skipped = table.skippedTithis[place] as number;
    const repeated = table.repeatedTithis[place] as number;
    if (skipped > 0 && skipped < tithi) offset--;
    if (repeated > 0 && repeated < tithi) offset++;
  }

  return offset;
}

/** The tithi of the civil day `offset` days into month `index`. */
function tithiAt(
  table: TithiMonthTable,
  index: number,
  offset: number,
): number {
  let tithi = Math.min(offset + 1, TITHIS);
  // Loop bound: at most two skipped and two repeated numbers part a tithi from `offset + 1`, so
  // each loop runs at most twice.
  while (offsetOfTithi(table, index, tithi) > offset) tithi--;
  while (
    offsetOfTithi(table, index, tithi) + daysOfTithi(table, index, tithi) <=
    offset
  ) {
    tithi++;
  }

  return tithi;
}

/** The calendar `definition` describes. Every member is O(1). */
export function tithiMonthsCalendar(
  definition: TithiMonthsDefinition,
): TithiMonthsCalendar {
  const { firstEpochDay, lastEpochDay, months } = definition;

  /**
   * The table indexes of a year's first month and of the month after its last.
   * @throws RangeError for a year the table has no month of
   */
  const yearSpan = (year: number): [number, number] => {
    const { years, yearStarts } = months();
    const place = year - (years[0] as number);
    const start = yearStarts[place];
    const end = yearStarts[place + 1];
    if (start === undefined || end === undefined) {
      throw new RangeError("year outside the table");
    }

    return [start, end];
  };

  /** The year and ordinal month of table index `index`. */
  const yearAndMonth = (index: number): { year: number; month: number } => {
    const year = months().years[index];
    if (year === undefined) {
      throw new RangeError("month outside the table");
    }

    return { year, month: index - yearSpan(year)[0] + 1 };
  };

  /** The table index of ordinal month `month` of `year`, which may lie in another year. */
  const indexOf = (year: number, month: number): number => {
    const index = yearSpan(year)[0] + month - 1;
    if (!(index >= 0 && index < months().monthNumbers.length)) {
      throw new RangeError("month outside the table");
    }

    return index;
  };

  const monthCodeAt = (index: number): string => {
    const { monthNumbers, leapMonths } = months();
    const leap = leapMonths[index] === 1;
    const number = (monthNumbers[index] as number) - (leap ? 1 : 0);

    return `M${String(number).padStart(2, "0")}${leap ? "L" : ""}`;
  };

  const dayAt = (epochDay: number): TithiDay => {
    if (!(epochDay >= firstEpochDay && epochDay <= lastEpochDay)) {
      throw new RangeError("date outside the calendar's range");
    }
    const table = months();
    const index = periodIndexOf(table.monthStarts, epochDay);
    const offset = epochDay - (table.monthStarts[index] as number);
    const tithi = tithiAt(table, index, offset);
    const repeatedDay =
      daysOfTithi(table, index, tithi) < 2
        ? null
        : offset === offsetOfTithi(table, index, tithi)
          ? "first"
          : "second";

    return {
      monthIndex: index,
      year: table.years[index] as number,
      monthNumber: table.monthNumbers[index] as number,
      isLeap: table.leapMonths[index] === 1,
      monthCode: monthCodeAt(index),
      tithi,
      repeatedDay,
    };
  };

  const keyOf = ({ tithi, repeatedDay }: TithiDay): number =>
    lunarDayKey(tithi, repeatedDay === "second");

  /**
   * The offset in month `index` of day key `key`. A key the month lacks gives the day of the largest
   * key below it, or the month's first day.
   */
  const offsetOfKey = (index: number, key: number): number => {
    const table = months();
    const tithi = Math.floor(key / 2);
    const days = daysOfTithi(table, index, tithi);
    const offset = offsetOfTithi(table, index, tithi);
    if (days === 0) return Math.max(offset - 1, 0);

    return offset + (days === 2 ? key % 2 : 0);
  };

  const epochDayOf = (year: number, month: number, key: number): number => {
    const index = indexOf(year, month);

    return (months().monthStarts[index] as number) + offsetOfKey(index, key);
  };

  /** The day key month `index` has for `key`, which may be outside the calendar's range. */
  const keyInMonth = (index: number, key: number): number => {
    const table = months();
    const offset = offsetOfKey(index, key);
    const tithi = tithiAt(table, index, offset);

    return lunarDayKey(tithi, offset > offsetOfTithi(table, index, tithi));
  };

  const regulateDay: ComputedCalendar["regulateDay"] = (
    year,
    month,
    key,
    overflow,
  ) => {
    const regulated = keyInMonth(indexOf(year, month), key);
    if (regulated !== key && overflow === "reject") {
      throw new RangeError("the month has no such day");
    }

    return regulated;
  };

  /**
   * The table indexes of the common and leap months the table numbers `number` between `start` and
   * `end`, `-1` for one the span does not hold.
   */
  const monthsNumbered = (number: number, start: number, end: number) => {
    const { monthNumbers, leapMonths } = months();
    const found = { common: -1, leap: -1 };
    // Loop bound: a year has 13 months at most.
    for (let index = start; index < end; index++) {
      if (monthNumbers[index] === number) {
        found[leapMonths[index] === 1 ? "leap" : "common"] = index;
      }
    }

    return found;
  };

  const ordinalOfMonthCode: ComputedCalendar["ordinalOfMonthCode"] = (
    year,
    monthCode,
    overflow,
  ) => {
    const parts = readMonthCode(monthCode);
    if (parts === null) {
      throw new RangeError("invalid month code");
    }
    const [start, end] = yearSpan(year);
    // `MnnL` is the table's leap month of the number after `nn`, and constrains to that number.
    const { common, leap } = monthsNumbered(
      parts.number + (parts.isLeap ? 1 : 0),
      start,
      end,
    );
    if (parts.isLeap && leap < 0 && overflow === "reject") {
      throw new RangeError("the year has no such leap month");
    }
    const found = parts.isLeap && leap >= 0 ? leap : common;
    if (found < 0) {
      throw new RangeError("the year has no such month");
    }

    return found - start + 1;
  };

  return Object.freeze({
    firstEpochDay,
    lastEpochDay,
    dayAt,
    epochDayOfTithi(
      year: number,
      monthCode: string,
      tithi: number,
      second: boolean,
    ): number {
      const month = ordinalOfMonthCode(year, monthCode, "reject");
      const key = regulateDay(
        year,
        month,
        lunarDayKey(tithi, second),
        "reject",
      );
      const epochDay = epochDayOf(year, month, key);
      if (!(epochDay >= firstEpochDay && epochDay <= lastEpochDay)) {
        throw new RangeError("date outside the calendar's range");
      }

      return epochDay;
    },
    fieldsAt(epochDay: number) {
      const day = dayAt(epochDay);

      return {
        year: day.year,
        month: day.monthIndex - yearSpan(day.year)[0] + 1,
        monthCode: day.monthCode,
        day: keyOf(day),
      };
    },
    ordinalOfMonthCode,
    monthCodeKey,
    daysInMonth(year: number, month: number): number {
      const index = indexOf(year, month);
      const { monthStarts } = months();

      return (
        (monthStarts[index + 1] as number) - (monthStarts[index] as number)
      );
    },
    regulateDay,
    epochDayOf,
    balanceMonth: (year: number, month: number) =>
      yearAndMonth(indexOf(year, month)),
    monthsBetween: (
      year0: number,
      month0: number,
      year1: number,
      month1: number,
    ) => indexOf(year1, month1) - indexOf(year0, month0),
  });
}
