/*
 * The read and build rules the Tibetan and Mongolian public functions share. The calendars differ
 * only in the core they pass in (`tibetan.ts`, `mongolian.ts`).
 */
import { epochDayOfDate, isoDateString } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { isOptionsArgument } from "../isObject";
import { type KalacakraCalendar, kalacakraDayKey } from "./kalacakra";

/** The last ISO year `ISODateWithinLimits` allows. A calendar year never runs ahead of it. */
const MAX_ISO_YEAR = 275_760;

/**
 * The fields `fieldsAt` gives for the ISO 8601 date `value`, or `null` when `value` is not a plain
 * ISO date.
 *
 * @throws RangeError for a date outside the calendar's range; the public function catches it
 */
export function readKalacakraDate<Fields>(
  fieldsAt: (epochDay: number) => Fields,
  value: unknown,
): Fields | null {
  const date = plainDateOf(value);

  return date === null ? null : fieldsAt(epochDayOfDate(date));
}

/** Which day of a number printed twice `options` asks for, or `null` for invalid options. */
function wantsSecondDay(options: unknown): boolean | null {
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

/**
 * The ISO date of a year, month code and printed day in `calendar`, or `""` when an argument is
 * invalid, the month has no such day, or the date is outside the calendar's range. It never clamps.
 *
 * `firstYear` bounds `year` before the core sees it: the core's arithmetic is exact only near the
 * years a date can name.
 *
 * @throws RangeError for a month code the year does not have, or a day number that is skipped or
 * (for `"second"`) not repeated; the public function catches it
 */
export function buildKalacakraDate(
  calendar: KalacakraCalendar,
  firstYear: number,
  year: unknown,
  monthCode: unknown,
  day: unknown,
  options: unknown,
): string {
  const second = wantsSecondDay(options);
  if (
    second === null ||
    !Number.isInteger(year) ||
    !Number.isInteger(day) ||
    typeof monthCode !== "string"
  ) {
    return "";
  }
  const y = year as number;
  const d = day as number;
  if (y < firstYear || y > MAX_ISO_YEAR || d < 1 || d > 30) {
    return "";
  }
  const month = calendar.ordinalOfMonthCode(y, monthCode, "reject");
  const key = calendar.regulateDay(
    y,
    month,
    kalacakraDayKey(d, second),
    "reject",
  );
  const epochDay = calendar.epochDayOf(y, month, key);

  return epochDay > calendar.lastEpochDay ? "" : isoDateString(epochDay);
}
