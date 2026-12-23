/*
 * The arithmetic two calendars of the Kālacakra tradition share: Phugpa Tibetan (`tibetan.ts`) and
 * New Genden Mongolian (`mongolian.ts`). They differ only in the constants passed in.
 *
 * A lunar month has 30 lunar days, each ending when the Moon has gained another 12 degrees on the
 * Sun. A civil day runs from dawn to dawn and is named by the lunar day current at its dawn, so a
 * number is skipped when two lunar days end on one civil day, and printed twice when none ends on
 * the first of two. A leap month takes the number of the month after it and comes first (`M06L`,
 * then `M06`).
 *
 * Sources: Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285): section 5 for months
 * and leap months, section 6 for days, section 7 for the mean motions, the two correction tables
 * and the true date, sections A.1 and A.3 for the constants. The Moon's anomaly moves 1/28 of a
 * turn a lunar day (section 7), not the exact mean 3781/105840; the two part by one day about once
 * in 4,100 days. Every fraction is scaled to whole numbers here, so no result rests on rounding.
 *
 * GMT computes these calendars itself because neither Temporal nor CLDR has an id for them (an
 * owner-approved exception to the rule that GMT does not compute dates CLDR names). A CLDR id that
 * every engine accepts would retire each (requested in CLDR-11440 and CLDR-19976); the calendar-id
 * canary watches.
 */
import type { MongolianCalendarDate } from "../../types/mongolian-calendar-date";
import { MAX_EPOCH_DAY } from "../epochDay";
import type { ComputedCalendar } from "./contract";
import { readMonthCode } from "./monthCode";

const floor = Math.floor;

/** The starting values of one calendar's text; lunar month 0 is the month they are given for. */
export interface KalacakraConstants {
  /** The year lunar months are counted from. */
  epochYear: number;
  /** Janson's beta: where month 0 stands in the 67 lunar to 65 solar month cycle, in 1/67. */
  beta: number;
  /** Mean date at the start of month 0: the whole Julian day. */
  epochJulianDay: number;
  /** The rest of that mean date, in 1/11312 day. */
  epochParts: number;
  /** The Moon's anomaly at the start of month 0, in 1/3528 of a turn. */
  moonIndex: number;
  /** The Sun's anomaly (mean longitude less a quarter turn) there, in 1/4824 of a turn. */
  sunIndex: number;
  /** The first epoch day the calendar reads: a New Year. */
  firstEpochDay: number;
}

/** Every field the two calendars share: the whole of the Mongolian date. */
export type KalacakraFields = MongolianCalendarDate;

/**
 * The shared contract plus a reader of every printed field. Inside the contract `day` is the sort
 * key `kalacakraDayKey` gives, never the printed number.
 */
export interface KalacakraCalendar extends ComputedCalendar {
  /** All read fields of the date `epochDay` names. */
  fullFieldsAt(epochDay: number): KalacakraFields;
}

/** The Julian day number of 1970-01-01, epoch day 0. */
const JDN_OF_EPOCH_DAY_0 = 2_440_588;
/** Parts of a day in the mean date. */
const DAY_PARTS = 11_312;
/** The mean lunar month and lunar day in those parts: 167025/5656 and 11135/11312 days. */
const MONTH_PARTS = 334_050;
const LUNAR_DAY_PARTS = 11_135;
/** One turn of each anomaly, and what it gains in a lunar month and a lunar day. */
const MOON_TURN = 3528;
const MOON_MONTH = 253;
const MOON_DAY = 126;
const SUN_TURN = 4824;
const SUN_MONTH = 390;
const SUN_DAY = 13;
/** Each turn has 28 and 12 table steps, of 126 and 402 units. */
const MOON_STEP = 126;
const SUN_STEP = 402;
/** Corrections in 1/60 day over the first quarter turn. */
const MOON_TABLE = [0, 5, 10, 15, 19, 22, 24, 25] as const;
const SUN_TABLE = [0, 6, 10, 11] as const;
/**
 * One day in the unit all three terms share: 11312 × 9045, which 60 × 126 and 60 × 402 divide
 * into 13534 and 4242 times.
 */
const TRUE_DAY = 102_317_040;
const MEAN_SCALE = 9045;
const MOON_SCALE = 13_534;
const SUN_SCALE = 4242;

const LUNAR_DAYS = 30;
/** 67 lunar months pass in 65 solar ones. */
const LUNAR_CYCLE = 67;
const SOLAR_CYCLE = 65;

/** `a` modulo `b`, from 0 up for any sign of `a`. */
function mod(a: number, b: number): number {
  return a - b * floor(a / b);
}

/**
 * A correction table read at `index`, times `step`. The table rises over a quarter turn, mirrors
 * back to 0 at the half turn and repeats with a minus sign; between entries it is a straight line.
 */
function correction(
  table: readonly number[],
  step: number,
  index: number,
): number {
  const quarter = (table.length - 1) * step;
  const inHalf = index % (2 * quarter);
  const rising = inHalf > quarter ? 2 * quarter - inHalf : inHalf;
  const i = floor(rising / step);
  const low = table[i] as number;
  // Past the last entry only at the quarter turn itself, where nothing is left to interpolate.
  const slope = (table[i + 1] ?? low) - low;
  const value = step * low + slope * (rising - i * step);

  return index < 2 * quarter ? value : -value;
}

/**
 * The mean date at the end of lunar day `d` of lunar month `n`, as a Julian day and 1/11312 parts,
 * with the anomalies of the Moon (1/3528 turn) and the Sun (1/4824 turn).
 */
export function meanPosition(
  constants: KalacakraConstants,
  n: number,
  d: number,
): { julianDay: number; parts: number; moonIndex: number; sunIndex: number } {
  const date = MONTH_PARTS * n + LUNAR_DAY_PARTS * d + constants.epochParts;

  return {
    julianDay: constants.epochJulianDay + floor(date / DAY_PARTS),
    parts: mod(date, DAY_PARTS),
    moonIndex: mod(
      MOON_MONTH * n + MOON_DAY * d + constants.moonIndex,
      MOON_TURN,
    ),
    sunIndex: mod(SUN_MONTH * n + SUN_DAY * d + constants.sunIndex, SUN_TURN),
  };
}

/** The epoch day in which lunar day `d` of lunar month `n` ends (the true date, Janson section 7). */
function lunarDayEnd(
  constants: KalacakraConstants,
  n: number,
  d: number,
): number {
  const { julianDay, parts, moonIndex, sunIndex } = meanPosition(
    constants,
    n,
    d,
  );
  // Whole days stay apart from the parts, so every product here is a safe integer.
  const rest =
    MEAN_SCALE * parts +
    MOON_SCALE * correction(MOON_TABLE, MOON_STEP, moonIndex) -
    SUN_SCALE * correction(SUN_TABLE, SUN_STEP, sunIndex);

  return julianDay + floor(rest / TRUE_DAY) - JDN_OF_EPOCH_DAY_0;
}

/**
 * The contract's `day` for a printed number: twice the number, plus 1 for the second of two days
 * with that number. Keys order the days of a month as they fall.
 */
export function kalacakraDayKey(day: number, second: boolean): number {
  return 2 * day + (second ? 1 : 0);
}

/** Sort key of a month code: a leap month sorts just before the common month of its number. */
function leapFirstMonthCodeKey(monthCode: string): number {
  const parts = readMonthCode(monthCode);
  if (parts === null) {
    throw new RangeError("invalid month code");
  }

  return 2 * parts.number - (parts.isLeap ? 1 : 0);
}

/** The calendar `constants` describe. Every member is O(1). */
export function kalacakraCalendar(
  constants: KalacakraConstants,
): KalacakraCalendar {
  const { epochYear, beta, epochJulianDay, firstEpochDay } = constants;

  /** Month `n`'s place in the 67-month cycle: 1 or 2 when it is a leap month (Janson section 5). */
  const isLeapMonth = (n: number): boolean => {
    const place = mod(SOLAR_CYCLE * n + beta, LUNAR_CYCLE);

    return place === 1 || place === 2;
  };

  /** The lunar month of the common month `number` of `year`; its leap month, if any, is one less. */
  const commonMonth = (year: number, number: number): number =>
    floor(
      (LUNAR_CYCLE * (12 * (year - epochYear) + number) - beta) / SOLAR_CYCLE,
    );

  const firstMonth = (year: number): number => {
    const n = commonMonth(year, 1);

    return isLeapMonth(n - 1) ? n - 1 : n;
  };

  /** The year and month number lunar month `n` carries. */
  const yearAndNumber = (n: number): { year: number; number: number } => {
    const solarMonth = -floor(-(SOLAR_CYCLE * n + beta) / LUNAR_CYCLE) - 1;
    const years = floor(solarMonth / 12);

    return { year: epochYear + years, number: solarMonth - 12 * years + 1 };
  };

  const monthStart = (n: number): number =>
    lunarDayEnd(constants, n - 1, LUNAR_DAYS) + 1;

  /** The lunar month `epochDay` falls in. */
  const monthAt = (epochDay: number): number => {
    const days = epochDay + JDN_OF_EPOCH_DAY_0 - epochJulianDay;
    // The true date is within a day of the mean one, so the estimate is one month off at most.
    const n = floor((days * DAY_PARTS) / MONTH_PARTS);
    if (monthStart(n) > epochDay) {
      return n - 1;
    }

    return monthStart(n + 1) <= epochDay ? n + 1 : n;
  };

  /** The day key of `epochDay`, which is in lunar month `n`. */
  const dayKeyAt = (n: number, epochDay: number): number => {
    const start = monthStart(n);
    let day = Math.min(epochDay - start + 1, LUNAR_DAYS);
    // Loop bound: a month skips two numbers and repeats two at most, so each loop runs at most
    // twice. The day is the lowest one that ends on or after `epochDay`.
    while (day > 1 && lunarDayEnd(constants, n, day - 1) >= epochDay) {
      day--;
    }
    let end = lunarDayEnd(constants, n, day);
    while (end < epochDay) {
      day++;
      end = lunarDayEnd(constants, n, day);
    }
    // A day before, in this month and past the end of the lunar day before: it prints this number.
    const second =
      end === epochDay &&
      epochDay > start &&
      (day === 1 || epochDay - 1 > lunarDayEnd(constants, n, day - 1));

    return kalacakraDayKey(day, second);
  };

  /**
   * The epoch day of day key `key` in lunar month `n`. A key the month lacks gives the day of the
   * largest key below it, or the month's first day.
   */
  const epochDayOfKey = (n: number, key: number): number => {
    const inRange = Math.min(Math.max(key, 2), 2 * LUNAR_DAYS + 1);
    const day = floor(inRange / 2);
    const start = monthStart(n);
    const previousEnd =
      day === 1 ? start - 1 : lunarDayEnd(constants, n, day - 1);

    return Math.max(
      start,
      Math.min(previousEnd + 1 + (inRange % 2), lunarDayEnd(constants, n, day)),
    );
  };

  const assertReadable = (epochDay: number): void => {
    if (!(epochDay >= firstEpochDay && epochDay <= MAX_EPOCH_DAY)) {
      throw new RangeError("date outside the calendar's range");
    }
  };

  const fieldsAt: ComputedCalendar["fieldsAt"] = (epochDay) => {
    assertReadable(epochDay);
    const n = monthAt(epochDay);
    const { year, number } = yearAndNumber(n);

    return {
      year,
      month: n - firstMonth(year) + 1,
      monthCode: `M${String(number).padStart(2, "0")}${isLeapMonth(n) ? "L" : ""}`,
      day: dayKeyAt(n, epochDay),
    };
  };

  const daysInMonth = (year: number, month: number): number => {
    const n = firstMonth(year) + month - 1;

    return monthStart(n + 1) - monthStart(n);
  };

  return Object.freeze({
    firstEpochDay,
    lastEpochDay: MAX_EPOCH_DAY,
    fieldsAt,
    fullFieldsAt(epochDay: number): KalacakraFields {
      const { year, month, monthCode, day: key } = fieldsAt(epochDay);
      const day = floor(key / 2);
      const first = firstMonth(year);
      const next = firstMonth(year + 1);
      const n = first + month - 1;
      const yearStart = monthStart(first);
      const isSecond = key % 2 === 1;
      // Only the first of two days falls before its lunar day ends.
      const isFirst = !isSecond && lunarDayEnd(constants, n, day) > epochDay;

      return {
        year,
        month,
        monthCode,
        day,
        repeatedDay: isSecond ? "second" : isFirst ? "first" : null,
        dayOfYear: epochDay - yearStart + 1,
        daysInMonth: daysInMonth(year, month),
        daysInYear: monthStart(next) - yearStart,
        monthsInYear: next - first,
        inLeapYear: next - first === 13,
        // Janson section 4: cycle 1 began in 1027.
        rabjung: floor((year - 1027) / 60) + 1,
        yearInRabjung: mod(year - 1027, 60) + 1,
      };
    },
    ordinalOfMonthCode(
      year: number,
      monthCode: string,
      overflow: "constrain" | "reject",
    ): number {
      const parts = readMonthCode(monthCode);
      if (parts === null || parts.number > 12) {
        throw new RangeError("invalid month code");
      }
      const common = commonMonth(year, parts.number);
      const hasLeap = isLeapMonth(common - 1);
      if (parts.isLeap && !hasLeap && overflow === "reject") {
        throw new RangeError("the year has no such leap month");
      }
      const n = parts.isLeap && hasLeap ? common - 1 : common;

      return n - firstMonth(year) + 1;
    },
    monthCodeKey: leapFirstMonthCodeKey,
    daysInMonth,
    regulateDay(
      year: number,
      month: number,
      day: number,
      overflow: "constrain" | "reject",
    ): number {
      const n = firstMonth(year) + month - 1;
      const key = dayKeyAt(n, epochDayOfKey(n, day));
      if (key !== day && overflow === "reject") {
        throw new RangeError("the month has no such day");
      }

      return key;
    },
    epochDayOf: (year: number, month: number, day: number) =>
      epochDayOfKey(firstMonth(year) + month - 1, day),
    balanceMonth(year: number, month: number) {
      const n = firstMonth(year) + month - 1;
      const target = yearAndNumber(n).year;

      return { year: target, month: n - firstMonth(target) + 1 };
    },
    monthsBetween: (
      year0: number,
      month0: number,
      year1: number,
      month1: number,
    ) => firstMonth(year1) + month1 - firstMonth(year0) - month0,
  });
}
