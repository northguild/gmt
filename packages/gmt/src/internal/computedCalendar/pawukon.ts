/*
 * The Balinese Pawukon: a cycle of 210 days, 30 wuku of seven days starting on Sunday, in which
 * ten weeks of 1 to 10 days run together. It has no year number. The 3-, 5-, 6- and 7-day weeks run
 * evenly, since 210 divides by each. The 4- and 8-day weeks hold one day for three days (Sunday to
 * Tuesday of Dungulan, wuku 11) and the 9-day week its first day for four (Sunday to Wednesday of
 * Sinta, wuku 1). The 1-, 2- and 10-day weeks come from the sum of the urip of the 5- and 7-day
 * days. Every function is closed and O(1): no loop, and no table beyond the two urip lists.
 *
 * Sources: Reingold & Dershowitz, the code for Calendrical Calculations 4th ed., calendar.l,
 * section "Balinese Calendar" (`bali-epoch`, `bali-pawukon-from-fixed`, `bali-week-from-fixed`), and
 * alone for how the urip sum gives the 1-, 2- and 10-day weeks (`bali-luang-from-fixed`,
 * `bali-dwiwara-from-fixed`, `bali-dasawara-from-fixed`); Wariga Siddhi (Yayasan Puri Kauhan Ubud,
 * 2023), p. 14-16 and p. 39-40, for the urip, the order of each week's days and the held days.
 * Numbers compared, no code copied. The 10-day week counts from 1, so Raksasa is 10 where
 * calendar.l writes 0.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception
 * to the rule that GMT does not compute dates CLDR names). A CLDR Balinese Pawukon calendar type
 * that every engine accepts would retire it; the calendar-id canary watches for that.
 */
import type { IsoWeekday } from "../../types/operating-schedule";
import type {
  BalinesePawukonDate,
  BalinesePawukonPosition,
} from "../../types/balinese-pawukon-date";
import { isoWeekdayOf } from "../epochDay";
import { isObject } from "../isObject";
import { mod } from "./mod";
import { pancawaraAt } from "./pancawara";

const floor = Math.floor;

/** Days in the cycle: 30 wuku of 7 days. */
const CYCLE_DAYS = 210;
/** 1970-01-01 is day 33 of the cycle, so its index is 32. */
const EPOCH_DAY_0_INDEX = 32;
/** Urip of the 5-day week, Umanis first (Wariga Siddhi, table 1). */
const PANCAWARA_URIP = [5, 9, 7, 4, 8];
/** Urip of the 7-day week in ISO order, so Sunday's 5 is last (Wariga Siddhi, table 1). */
const DAY_OF_WEEK_URIP = [4, 3, 7, 8, 6, 9, 5];

function assertEpochDay(epochDay: number): void {
  if (!Number.isSafeInteger(epochDay)) {
    throw new RangeError(`Not a safe integer epoch day: ${epochDay}`);
  }
}

/** The 0-based day of the cycle of a position: a wuku starts on Sunday, and `7 % 7` is 0. */
function indexOf({ wuku, dayOfWeek }: BalinesePawukonPosition): number {
  return 7 * (wuku - 1) + (dayOfWeek % 7);
}

/**
 * The ten weeks of the day `epochDay` days from 1970-01-01.
 * @throws RangeError when `epochDay` is not a safe integer
 */
export function pawukonAt(epochDay: number): BalinesePawukonDate {
  assertEpochDay(epochDay);
  const i = mod(epochDay + EPOCH_DAY_0_INDEX, CYCLE_DAYS);
  // `isoWeekdayOf` is typed `number`; it returns 1 to 7.
  const dayOfWeek = isoWeekdayOf(epochDay) as IsoWeekday;
  const pancawara = pancawaraAt(epochDay);
  // Indexes 70 to 72, Sunday to Tuesday of Dungulan, share one day of the 4- and 8-day weeks.
  const h = i - Math.min(Math.max(i - 70, 0), 2);
  const urip = PANCAWARA_URIP[pancawara - 1] + DAY_OF_WEEK_URIP[dayOfWeek - 1];
  const even = urip % 2 === 0;

  return {
    day: i + 1,
    wuku: floor(i / 7) + 1,
    ekawara: even ? null : 1,
    dwiwara: even ? 1 : 2,
    triwara: (i % 3) + 1,
    caturwara: (h % 4) + 1,
    pancawara,
    sadwara: (i % 6) + 1,
    dayOfWeek,
    astawara: (h % 8) + 1,
    // Indexes 0 to 3 are all Dangu.
    sangawara: (Math.max(i - 3, 0) % 9) + 1,
    dasawara: (urip % 10) + 1,
  };
}

/**
 * The latest day `<= epochDay` at this position. Fields are assumed valid; the caller checks them.
 * @throws RangeError when `epochDay` is not a safe integer
 */
export function pawukonOnOrBefore(
  position: BalinesePawukonPosition,
  epochDay: number,
): number {
  assertEpochDay(epochDay);
  return (
    epochDay - mod(epochDay + EPOCH_DAY_0_INDEX - indexOf(position), CYCLE_DAYS)
  );
}

/**
 * The first day `>= epochDay` at this position. Fields are assumed valid; the caller checks them.
 * @throws RangeError when `epochDay` is not a safe integer
 */
export function pawukonOnOrAfter(
  position: BalinesePawukonPosition,
  epochDay: number,
): number {
  assertEpochDay(epochDay);
  return (
    epochDay + mod(indexOf(position) - EPOCH_DAY_0_INDEX - epochDay, CYCLE_DAYS)
  );
}

/**
 * The position of a caller's object, or `null` unless it is an Object whose `wuku` is an integer 1
 * to 30 and `dayOfWeek` an integer 1 to 7 (0 is refused, not read as Sunday). Each property is read
 * once; nothing is converted.
 */
export function readPawukonPosition(
  value: unknown,
): BalinesePawukonPosition | null {
  if (!isObject(value)) {
    return null;
  }
  const { wuku, dayOfWeek } = value as BalinesePawukonPosition;
  return Number.isInteger(wuku) &&
    wuku >= 1 &&
    wuku <= 30 &&
    Number.isInteger(dayOfWeek) &&
    dayOfWeek >= 1 &&
    dayOfWeek <= 7
    ? { wuku, dayOfWeek }
    : null;
}
