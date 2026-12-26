/*
 * What calendars that number their days by the lunar day share: a number can be skipped, or printed
 * on two days.
 */
import { isOptionsArgument } from "../isObject";

/**
 * The contract's `day` for a printed number: twice the number, plus 1 for the second of two days
 * with that number. Keys order the days of a month as they fall.
 */
export function lunarDayKey(day: number, second: boolean): number {
  return 2 * day + (second ? 1 : 0);
}

/** Which day of a number printed twice `options` asks for, or `null` for invalid options. */
export function wantsSecondDay(options: unknown): boolean | null {
  if (!isOptionsArgument(options)) {
    return null;
  }
  const repeatedDay = (options as { repeatedDay?: unknown } | undefined)
    ?.repeatedDay;
  if (repeatedDay === "second") {
    return true;
  }

  return repeatedDay === undefined ||
    repeatedDay === null ||
    repeatedDay === "first"
    ? false
    : null;
}
