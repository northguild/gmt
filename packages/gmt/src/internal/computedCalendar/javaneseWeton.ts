/*
 * The Javanese weton: a day's weekday together with its place in the five-day market week
 * (pasaran): 1 Legi, 2 Pahing, 3 Pon, 4 Wage, 5 Kliwon. The pair comes back every 35 days.
 *
 * - Both cycles run unbroken through every count (kurup) of the Javanese calendar, so a weton takes
 *   no kurup, and every epoch day has one.
 * - The five-day week is the Balinese pancawara (`pancawara.ts`), whose Umanis is the Javanese
 *   Legi.
 * - There is no index within the 35-day round: no source used names its first day, so the pair itself
 *   is the weton.
 * - No CLDR id covers either cycle.
 *
 * Sources: the Yogyakarta palace's article on the Sultan Agung calendar (kratonjogja.id) for the
 * names, and the thesis of Rizki Mubarok, UIN Walisongo, for their numbering.
 */
import type { JavaneseWeton } from "../../types/javanese-calendar-date";
import type { IsoWeekday } from "../../types/operating-schedule";
import {
  epochDayOfDate,
  isoDateString,
  isoWeekdayOf,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { isObject } from "../isObject";
import { mod } from "./mod";
import { pancawaraAt } from "./pancawara";

/**
 * The weton of `epochDay` (days from 1970-01-01).
 * @throws RangeError when `epochDay` is not a safe integer (from `pancawaraAt`)
 */
export function wetonAt(epochDay: number): JavaneseWeton {
  // Both helpers are typed `number`; they return 1 to 7 and 1 to 5.
  return {
    dayOfWeek: isoWeekdayOf(epochDay) as IsoWeekday,
    pasaran: pancawaraAt(epochDay) as JavaneseWeton["pasaran"],
  };
}

/** The nearest day at `weton`, `epochDay` included: 1 looks forward, -1 back. Fields already checked. */
export function wetonDayFrom(
  { dayOfWeek, pasaran }: JavaneseWeton,
  epochDay: number,
  direction: 1 | -1,
): number {
  const from = wetonAt(epochDay);
  // 15 is 1 modulo 7 and 0 modulo 5, and 21 is 0 modulo 7 and 1 modulo 5, so `steps` days move the
  // weekday and the pasaran each by the right amount. 7 and 5 share no factor, so exactly one day in
  // any 35 has the pair (Chinese remainder theorem).
  const steps =
    15 * (dayOfWeek - from.dayOfWeek) + 21 * (pasaran - from.pasaran);
  return epochDay + direction * mod(direction * steps, 35);
}

/**
 * The caller's weton, or `null` unless it is an Object with integers `dayOfWeek` 1-7 and `pasaran`
 * 1-5; each is read once.
 */
export function readJavaneseWeton(value: unknown): JavaneseWeton | null {
  if (!isObject(value)) {
    return null;
  }
  const { dayOfWeek, pasaran } = value as Partial<
    Record<keyof JavaneseWeton, unknown>
  >;
  return isWithin(dayOfWeek, 7) && isWithin(pasaran, 5)
    ? ({ dayOfWeek, pasaran } as JavaneseWeton)
    : null;
}

/** Whether `value` is an integer from 1 to `last`. */
function isWithin(value: unknown, last: number): boolean {
  return (
    Number.isInteger(value) &&
    (value as number) >= 1 &&
    (value as number) <= last
  );
}

/**
 * The ISO date of the nearest day at `weton` from the ISO date `date`, that day included, or `""`
 * when either argument is invalid or the match is outside Temporal's dates.
 */
export function buildDateFromWeton(
  weton: unknown,
  date: string,
  direction: 1 | -1,
): string {
  const read = readJavaneseWeton(weton);
  const from = read === null ? null : plainDateOf(date);
  if (read === null || from === null) {
    return "";
  }
  const result = wetonDayFrom(read, epochDayOfDate(from), direction);
  return result < MIN_EPOCH_DAY || result > MAX_EPOCH_DAY
    ? ""
    : isoDateString(result);
}
