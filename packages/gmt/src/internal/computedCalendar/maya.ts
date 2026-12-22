/*
 * The three Maya day counts as GMT reads them. The Long Count numbers days from `0.0.0.0.0`: kin
 * (1 day), winal (20), tun (360), katun (7,200) and baktun (144,000). The Tzolkʼin pairs a number
 * 1 to 13 with a name 1 to 20 (260 days). The Haabʼ has 18 months of 20 days and a 5-day month
 * (365 days). Together the Tzolkʼin and Haabʼ form the Calendar Round of 18,980 days.
 *
 * Every function here works on `n`, the days since Long Count `0.0.0.0.0`, so the caller's
 * correlation stays outside: `n = epochDay - (correlation - JDN_OF_EPOCH_DAY_0)`. All formulas are
 * closed and O(1): no table and no loop.
 *
 * Sources: Reingold & Dershowitz, Calendrical Calculations 4th ed. chapter 11 (`mayan-long-count-from-fixed`
 * (11.3), `mayan-tzolkin-from-fixed` (11.9), `mayan-haab-from-fixed` (11.6),
 * `mayan-calendar-round-on-or-before` (11.13)); Thompson 1935 (584285) and Thompson 1950:304
 * (584283) for the correlation. Numbers compared, no code copied.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception
 * to the rule that GMT does not compute dates CLDR names). A CLDR Maya calendar type that every
 * engine accepts would retire it; the calendar-id canary watches for that.
 */
import type { MayaHaabDate, MayaTzolkinDate } from "../../types";
import { MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import { isObject } from "../isObject";

const floor = Math.floor;

/** JDN of 1970-01-01; epoch day 0. A correlation is the JDN of Long Count 0.0.0.0.0. */
const JDN_OF_EPOCH_DAY_0 = 2_440_588;
/** Days per Long Count place (CC section 11.1). */
const KIN = 1;
const WINAL = 20 * KIN;
const TUN = 18 * WINAL;
const KATUN = 20 * TUN;
const BAKTUN = 20 * KATUN;
/** Cycle lengths (CC section 11.2). */
const TZOLKIN_DAYS = 260;
const HAAB_DAYS = 365;
const CALENDAR_ROUND_DAYS = 18_980;

/** `a` modulo `b` with the sign of `b`, so a negative `a` still lands in `0` to `b - 1`. */
function mod(a: number, b: number): number {
  return ((a % b) + b) % b;
}

function assertDayCount(n: number): void {
  if (!Number.isSafeInteger(n)) {
    throw new RangeError(`Not a safe integer day count: ${n}`);
  }
}

/**
 * The epoch day of Long Count `0.0.0.0.0` for a caller's `correlation`, or `null` unless the
 * correlation is an integer whose day lies in TC39 `ISODateWithinLimits`.
 */
export function mayaEpochDayOf(correlation: unknown): number | null {
  if (typeof correlation !== "number" || !Number.isInteger(correlation)) {
    return null;
  }
  const epochDay = correlation - JDN_OF_EPOCH_DAY_0;
  return epochDay >= MIN_EPOCH_DAY && epochDay <= MAX_EPOCH_DAY
    ? epochDay
    : null;
}

/**
 * The Long Count places `[baktun, katun, tun, winal, kin]` of `n` days since `0.0.0.0.0`; floor
 * quotients, so days before the epoch have a negative baktun and lower places in range.
 * @throws RangeError when `n` is not a safe integer
 */
export function mayaLongCountAt(
  n: number,
): [number, number, number, number, number] {
  assertDayCount(n);
  const baktun = floor(n / BAKTUN);
  let rest = n - baktun * BAKTUN;
  const katun = floor(rest / KATUN);
  rest -= katun * KATUN;
  const tun = floor(rest / TUN);
  rest -= tun * TUN;
  const winal = floor(rest / WINAL);
  return [baktun, katun, tun, winal, rest - winal * WINAL];
}

/** `b.k.t.w.kin` in plain decimals; a `-` sign on the baktun only. */
export function formatMayaLongCount(
  places: readonly [number, number, number, number, number],
): string {
  return places.join(".");
}

const LONG_COUNT =
  /^(-?(?:0|[1-9]\d*))\.(0|1?\d)\.(0|1?\d)\.(0|1?\d)\.(0|1?\d)$/;

/**
 * Days since `0.0.0.0.0` of a Long Count string, or `null` for anything outside the strict
 * grammar: five unpadded places, katun and tun 0 to 19, winal 0 to 17, kin 0 to 19, baktun any
 * integer (no `-0`, no `+`) whose day count is a safe integer.
 */
export function parseMayaLongCount(text: unknown): number | null {
  if (typeof text !== "string") {
    return null;
  }
  const match = LONG_COUNT.exec(text);
  if (match === null) {
    return null;
  }
  const baktun = Number(match[1]);
  const katun = Number(match[2]);
  const tun = Number(match[3]);
  const winal = Number(match[4]);
  const kin = Number(match[5]);
  if (
    Object.is(baktun, -0) ||
    katun > 19 ||
    tun > 19 ||
    winal > 17 ||
    kin > 19
  ) {
    return null;
  }
  const n = baktun * BAKTUN + katun * KATUN + tun * TUN + winal * WINAL + kin;
  return Number.isSafeInteger(n) ? n : null;
}

/**
 * The Tzolkʼin of day `n`; `n = 0` is 4 Ajaw (CC section 11.2).
 * @throws RangeError when `n` is not a safe integer
 */
export function mayaTzolkinAt(n: number): MayaTzolkinDate {
  assertDayCount(n);
  return { number: mod(n + 3, 13) + 1, name: mod(n + 19, 20) + 1 };
}

/**
 * The Haabʼ of day `n`; `n = 0` is 8 Kumkʼu, month 18 (CC section 11.2).
 * @throws RangeError when `n` is not a safe integer
 */
export function mayaHaabAt(n: number): MayaHaabDate {
  assertDayCount(n);
  const c = mod(n + 348, HAAB_DAYS);
  return { month: floor(c / 20) + 1, day: mod(c, 20) };
}

/** `n` modulo 365 of every day with this Haabʼ position. */
function haabOffset(haab: MayaHaabDate): number {
  return mod(haab.day + 20 * (haab.month - 1) - 348, HAAB_DAYS);
}

/** `n` modulo 260 of every day with this Tzolkʼin position. */
function tzolkinOffset(tzolkin: MayaTzolkinDate): number {
  const { number, name } = tzolkin;
  return mod(
    mod(number - 1 + 39 * (number - name), TZOLKIN_DAYS) - 159,
    TZOLKIN_DAYS,
  );
}

/**
 * The latest day `<= n` with this Tzolkʼin. Fields are assumed valid; the caller checks them.
 * @throws RangeError when `n` is not a safe integer
 */
export function mayaTzolkinOnOrBefore(
  tzolkin: MayaTzolkinDate,
  n: number,
): number {
  assertDayCount(n);
  return n - mod(n - tzolkinOffset(tzolkin), TZOLKIN_DAYS);
}

/**
 * The latest day `<= n` with this Haabʼ. Fields are assumed valid; the caller checks them.
 * @throws RangeError when `n` is not a safe integer
 */
export function mayaHaabOnOrBefore(haab: MayaHaabDate, n: number): number {
  assertDayCount(n);
  return n - mod(n - haabOffset(haab), HAAB_DAYS);
}

/**
 * The latest day `<= n` with this Tzolkʼin and Haabʼ together, or `null` for a pair that never
 * occurs (only 18,980 of the 94,900 pairs do). Joins the two offsets by the Chinese remainder
 * theorem: gcd(260, 365) = 5, and 21 times 5 is 1 modulo 52. Fields are assumed valid.
 * @throws RangeError when `n` is not a safe integer
 */
export function mayaCalendarRoundOnOrBefore(
  tzolkin: MayaTzolkinDate,
  haab: MayaHaabDate,
  n: number,
): number | null {
  assertDayCount(n);
  const hOff = haabOffset(haab);
  const d = tzolkinOffset(tzolkin) - hOff;
  if (mod(d, 5) !== 0) {
    return null;
  }
  const k = mod(5 * (d / 5), 52);
  const n0 = mod(hOff + HAAB_DAYS * k, CALENDAR_ROUND_DAYS);
  return n - mod(n - n0, CALENDAR_ROUND_DAYS);
}

/**
 * The Tzolkʼin of a caller's object, or `null` unless it is an Object whose `number` is an
 * integer 1 to 13 and `name` an integer 1 to 20. Each property is read once; nothing is converted.
 */
export function readMayaTzolkin(value: unknown): MayaTzolkinDate | null {
  if (!isObject(value)) {
    return null;
  }
  const { number, name } = value as MayaTzolkinDate;
  return Number.isInteger(number) &&
    number >= 1 &&
    number <= 13 &&
    Number.isInteger(name) &&
    name >= 1 &&
    name <= 20
    ? { number, name }
    : null;
}

/**
 * The Haabʼ of a caller's object, or `null` unless it is an Object whose `month` is an integer 1
 * to 19 and `day` an integer 0 to 19 (0 to 4 in month 19). Each property is read once; nothing is
 * converted.
 */
export function readMayaHaab(value: unknown): MayaHaabDate | null {
  if (!isObject(value)) {
    return null;
  }
  const { month, day } = value as MayaHaabDate;
  return Number.isInteger(month) &&
    month >= 1 &&
    month <= 19 &&
    Number.isInteger(day) &&
    day >= 0 &&
    day <= (month === 19 ? 4 : 19)
    ? { month, day }
    : null;
}
