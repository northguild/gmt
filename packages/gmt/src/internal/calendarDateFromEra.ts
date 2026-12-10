import { isLunisolar } from "./lunisolar";
import { Temporal } from "./temporal";
import { assertEraCode, isEraCodeCompatNeeded } from "./temporalCompat";

/**
 * The date of `day` of `monthCode` in `eraYear` of `era` in the calendar `calendarId`. Throws
 * where the input is invalid or the date does not exist: RangeError for an unknown era, a month
 * code the calendar year lacks or a day it lacks, TypeError for a calendar with no eras
 * (iso8601, chinese, dangi). An era written in capitals, with spaces or as one letter is refused with RangeError by the D36 guard
 * (`assertEraCode`) where the polyfill would accept it; the engine's own error type for other
 * malformed eras is not relied on.
 *
 * The date is Temporal's own `PlainDate.from` with `overflow: "reject"`, so nothing is moved. An
 * era year is not range-checked (Intl era/monthCode §4.1.24 step 14): `heisei` 32 is 2020.
 *
 * @returns the date as an ISO-calendar PlainDate
 */
export function calendarDateFromEra(
  calendarId: string,
  era: string,
  eraYear: number,
  monthCode: string,
  day: number,
): Temporal.PlainDate {
  if (isLunisolar(calendarId)) {
    // No era (Intl era/monthCode §1.1 Table 1), and never a host read of `chinese` or `dangi`.
    throw new TypeError(`${calendarId} has no eras`);
  }
  if (isEraCodeCompatNeeded()) {
    assertEraCode(era);
  }
  return Temporal.PlainDate.from(
    { calendar: calendarId, era, eraYear, monthCode, day },
    { overflow: "reject" },
  ).withCalendar("iso8601");
}
